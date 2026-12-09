import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import ModuleHeading from 'frontend/components/admin/module-heading';
import DataTable from 'frontend/components/ui/data-table';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxNote from 'frontend/components/ui/ux-note';
import UxBadge from 'frontend/components/ui/ux-badge';
import money from 'frontend/helpers/money';
import formatDate from 'frontend/helpers/format-date';
import stateLabel from 'frontend/helpers/state-label';
import * as business from 'frontend/utils/business';
import { toCents } from 'frontend/utils/business-data';
import { formLines, cents } from 'frontend/utils/admin-forms';

const CONDITIONS = [
  ['BUENO', 'Buena'],
  ['DANADO', 'Dañada'],
];

// Unidades recibidas ahora, por variante y condición.
function receivedItems(form) {
  const items = [...form.querySelectorAll('[data-receive-line]')]
    .map((line) => ({
      variantId: Number(line.dataset.variant),
      quantity: Number(line.querySelector('[name^="quantity_"]').value),
      condition: line.querySelector('[name^="condition_"]').value,
    }))
    .filter((line) => line.quantity > 0);
  if (!items.length)
    throw new Error('Indica al menos una cantidad mayor que cero.');
  return items;
}

// Detalle de una compra con recepción, devolución, pago, factura, reintegro y cancelación.
export default class PurchaseDetail extends Component {
  @service workspace;
  @service session;
  conditions = CONDITIONS;

  get r() {
    return this.args.detail;
  }

  get m() {
    return this.workspace.metadata;
  }

  get id() {
    return this.r.purchase.numCompra;
  }

  get isAdmin() {
    return this.session.user.roles.includes('admin');
  }

  sku = (code) =>
    this.m.variants.find((v) => v.codVariante === code)?.sku || code;

  get itemRows() {
    return this.r.items.map((l) => ({
      prenda: l.descripcionProducto,
      SKU: this.sku(l.codVariante),
      solicitadas: l.cantidad,
      recibidas: l.received,
      pendientes: l.pending,
      costoUSD: l.costoUnitario,
    }));
  }

  get pendingItems() {
    return this.r.items
      .filter((l) => l.pending > 0)
      .map((l) => ({ ...l, sku: this.sku(l.codVariante) }));
  }

  get total() {
    return cents(this.r.purchase.total);
  }

  get canReceive() {
    return ['CONFIRMADA', 'PARCIAL'].includes(this.r.status);
  }

  get cancelled() {
    return this.r.status === 'CANCELADA';
  }

  get canPay() {
    return this.isAdmin && !this.r.payment && !this.cancelled;
  }

  get canInvoice() {
    return this.isAdmin && !this.r.invoice.length && !this.cancelled;
  }

  get canCancel() {
    return (
      this.isAdmin &&
      !this.r.receipts.length &&
      !this.r.payment &&
      !this.cancelled
    );
  }

  get canReimburse() {
    return this.isAdmin && this.r.returns.length;
  }

  get accounts() {
    return this.m.accounts.map((r) => [r.codCuentaFinanciera, r.nombre]);
  }

  get methods() {
    return this.m.methods
      .filter((x) => x.nombre !== 'EFECTIVO')
      .map((x) => [x.codMetodoPago, x.nombre]);
  }

  get lots() {
    return this.args.lots.map((l) => [
      l.codLote,
      `${l.codigo} · Variante ${l.codVariante}`,
    ]);
  }

  get returns() {
    return this.r.returns.map((d) => [
      d.numDevolucionCompra,
      `Devolución #${d.numDevolucionCompra}`,
    ]);
  }

  get invoiceNumber() {
    return this.r.invoice[0]?.numeroDocumento || 'Sin registrar';
  }

  get paymentText() {
    return this.r.payment ? stateLabel(this.r.payment.estado) : 'Sin registrar';
  }

  get reimbursements() {
    return this.r.reimbursements.map((x) => ({
      ...x,
      amount: cents(x.importe),
    }));
  }

  async run(
    op,
    values,
    form,
    request,
    message = 'Cambios guardados correctamente.',
  ) {
    const result = await this.workspace.perform(
      op,
      values,
      form ? formLines(form) : [],
      request,
    );
    if (result?.cancelled) return 'Cancelación descartada.';
    await this.workspace.reload(message);
  }

  @action receive(values, form) {
    return this.run(
      'receive',
      values,
      form,
      (operationKey) =>
        business.send(`/compras/${this.id}/recepciones`, {
          operationKey,
          items: receivedItems(form),
          note: values.note,
        }),
      'Recepción registrada. El inventario fue actualizado.',
    );
  }

  @action pay(values) {
    return this.run('pay-purchase', values, null, (operationKey) =>
      business.send(`/compras/${this.id}/pago`, {
        operationKey,
        accountId: Number(values.accountId),
        methodId: Number(values.methodId),
        reference: values.reference,
      }),
    );
  }

  @action invoice(values) {
    return this.run('invoice-purchase', values, null, () =>
      business.send(`/compras/${this.id}/factura`, {
        document: values.document,
        date: values.date,
      }),
    );
  }

  @action giveBack(values) {
    return this.run('return-purchase', values, null, (operationKey) =>
      business.send(`/compras/${this.id}/devoluciones`, {
        operationKey,
        lotId: Number(values.lotId),
        quantity: Number(values.quantity),
        reason: values.reason,
      }),
    );
  }

  @action reimburse(values) {
    return this.run('reimburse-purchase', values, null, (operationKey) =>
      business.send(`/compras/${this.id}/reintegros`, {
        operationKey,
        returnId: Number(values.returnId),
        accountId: Number(values.accountId),
        amount: toCents(values.amount),
        reference: values.reference,
        reason: values.reason,
      }),
    );
  }

  @action cancel(values) {
    return this.run('cancel-purchase', values, null, async () => {
      if (!window.confirm('¿Cancelar esta compra?')) return { cancelled: true };
      return business.send(`/compras/${this.id}/cancelar`, {
        reason: values.reason,
      });
    });
  }

  <template>
    <ModuleHeading
      @title="Compra #{{this.id}}"
      @description="{{this.r.supplier.name}} · {{stateLabel this.r.status}}"
    >
      <button class="ux-secondary" type="button" {{on "click" @onBack}}>← Volver</button>
    </ModuleHeading>
    <div class="ux-detail-grid">
      <div>
        <section class="ux-card">
          <h2>Prendas solicitadas</h2>
          <DataTable @rows={{this.itemRows}} @caption="Detalle de compra" />
          <p class="ux-total">Total {{money this.total}}</p>
        </section>
        {{#if this.canReceive}}
          <UxForm
            @op="receive"
            @title="Recibir mercadería"
            @button="Registrar recepción"
            @onSubmit={{this.receive}}
          >
            <input type="hidden" name="id" value={{this.id}} />
            <p class="ux-wide">Registra lo recibido ahora. Si una misma variante
              llega en dos condiciones, realiza una recepción por condición.</p>
            {{#each this.pendingItems as |l|}}
              <div
                class="ux-line"
                data-receive-line
                data-variant={{l.codVariante}}
              >
                <strong>{{l.descripcionProducto}}<small>SKU
                    {{l.sku}}
                    · Pendiente:
                    {{l.pending}}</small></strong>
                <UxField
                  @label="Unidades recibidas"
                  @name="quantity_{{l.codVariante}}"
                  @type="number"
                  @value="0"
                  min="0"
                  max={{l.pending}}
                  required
                />
                <UxSelect
                  @name="condition_{{l.codVariante}}"
                  @label="Condición"
                  @options={{this.conditions}}
                  @value="BUENO"
                  @noEmpty={{true}}
                />
              </div>
            {{/each}}
            <UxField @label="Observación" @name="note" maxlength="300" />
          </UxForm>
        {{/if}}
        {{#if @lots.length}}
          <UxForm
            @op="return-purchase"
            @title="Devolver al proveedor"
            @button="Registrar salida al proveedor"
            @onSubmit={{this.giveBack}}
          >
            <input type="hidden" name="id" value={{this.id}} />
            <UxSelect
              @name="lotId"
              @label="Lote de esta compra"
              @options={{this.lots}}
            />
            <UxField
              @label="Unidades a devolver"
              @name="quantity"
              @type="number"
              @value="1"
              min="1"
              max="10000"
              required
            />
            <UxNote />
          </UxForm>
        {{/if}}
        {{#if this.canCancel}}
          <details class="ux-card"><summary>Cancelar compra sin recepción ni
              pago</summary>
            <UxForm
              @op="cancel-purchase"
              @title="Cancelar compra"
              @button="Cancelar compra"
              @onSubmit={{this.cancel}}
            >
              <input type="hidden" name="id" value={{this.id}} />
              <UxNote />
            </UxForm>
          </details>
        {{/if}}
      </div>
      <aside>
        <section class="ux-card">
          <h2>Seguimiento de compra</h2>
          <UxBadge @value={{this.r.status}} />
          <p>{{this.r.receipts.length}} recepciones registradas</p>
          <p>Pago: {{this.paymentText}}</p>
          <p>Factura: {{this.invoiceNumber}}</p>
          {{#each this.r.receipts as |x|}}
            <p>Recepción #{{x.numRecepcion}} · {{formatDate x.fecha}}</p>
          {{/each}}
          {{#each this.reimbursements as |x|}}
            <p>Reintegro #{{x.numReintegro}} · {{money x.amount}}</p>
          {{/each}}
        </section>
        {{#if this.canPay}}
          <UxForm
            @op="pay-purchase"
            @title="Registrar pago al proveedor"
            @button="Registrar pago completo"
            @onSubmit={{this.pay}}
          >
            <input type="hidden" name="id" value={{this.id}} />
            <UxSelect
              @name="accountId"
              @label="Cuenta receptora"
              @options={{this.accounts}}
            />
            <UxSelect
              @name="methodId"
              @label="Método"
              @options={{this.methods}}
            />
            <UxField
              @label="Referencia bancaria"
              @name="reference"
              required
              minlength="3"
              maxlength="100"
            />
          </UxForm>
        {{/if}}
        {{#if this.canInvoice}}
          <UxForm
            @op="invoice-purchase"
            @title="Factura del proveedor"
            @button="Guardar factura"
            @onSubmit={{this.invoice}}
          >
            <input type="hidden" name="id" value={{this.id}} />
            <UxField
              @label="Número de documento"
              @name="document"
              required
              pattern="[A-Za-z0-9_\-]{3,30}"
            />
            <UxField
              @label="Fecha de emisión"
              @name="date"
              @type="date"
              required
            />
          </UxForm>
        {{/if}}
        {{#if this.canReimburse}}
          <UxForm
            @op="reimburse-purchase"
            @title="Reintegro recibido"
            @button="Registrar reintegro"
            @onSubmit={{this.reimburse}}
          >
            <input type="hidden" name="id" value={{this.id}} />
            <UxSelect
              @name="returnId"
              @label="Devolución al proveedor"
              @options={{this.returns}}
            />
            <UxSelect
              @name="accountId"
              @label="Cuenta receptora"
              @options={{this.accounts}}
            />
            <UxField
              @label="Importe recibido USD"
              @name="amount"
              @type="number"
              min="0.01"
              step="0.01"
              required
            />
            <UxField
              @label="Referencia bancaria"
              @name="reference"
              required
              minlength="3"
              maxlength="100"
            />
            <UxNote />
          </UxForm>
        {{/if}}
      </aside>
    </div>
  </template>
}
