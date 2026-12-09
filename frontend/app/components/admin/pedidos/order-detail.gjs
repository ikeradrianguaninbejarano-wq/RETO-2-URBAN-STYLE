import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import ModuleHeading from 'frontend/components/admin/module-heading';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxNote from 'frontend/components/ui/ux-note';
import UxBadge from 'frontend/components/ui/ux-badge';
import DataTable from 'frontend/components/ui/data-table';
import InvoiceSheet from 'frontend/components/cuenta/invoice-sheet';
import money from 'frontend/helpers/money';
import formatDate from 'frontend/helpers/format-date';
import stateLabel from 'frontend/helpers/state-label';
import eq from 'frontend/helpers/eq';
import * as business from 'frontend/utils/business';
import { formLines, returnedItems, cents } from 'frontend/utils/admin-forms';
import { printElement } from 'frontend/utils/print';
import { paymentLabel } from 'frontend/utils/checkout';
import fieldRule from 'frontend/modifiers/field-rule';

const NEXT = {
  PENDIENTE: 'PREPARADA',
  PREPARADA: 'ENVIADA',
  ENVIADA: 'ENTREGADA',
};
const CONDITIONS = [
  ['BUENO', 'Buena, vendible'],
  ['DANADO', 'Dañada, no vendible'],
];

// Detalle de un pedido: prendas, preparación, entrega, factura y devolución.
// El pago se confirma en el checkout; aquí solo se consulta su resumen.
export default class OrderDetail extends Component {
  @service workspace;
  @service session;
  @tracked invoice = null;
  conditions = CONDITIONS;

  get r() {
    return this.args.detail;
  }

  get m() {
    return this.workspace.metadata;
  }

  get s() {
    return this.r.sale;
  }

  get id() {
    return this.s.numVenta;
  }

  get paid() {
    return this.r.status === 'CONFIRMADA';
  }

  get next() {
    return NEXT[this.r.delivery?.estadoEntrega];
  }

  get total() {
    return cents(this.s.total);
  }

  get subtitle() {
    const status = this.paid ? 'Pago confirmado' : stateLabel(this.r.status);
    return `${status} · ${formatDateText(this.s.fechaVenta)}`;
  }

  get items() {
    return this.r.items.map((l) => ({
      ...l,
      unit: cents(l.precioUnitario),
      lineTotal: cents(
        Number(l.precioUnitario) * l.cantidad -
          Number(l.descuentoImporte) +
          Number(l.impuesto),
      ),
    }));
  }

  get deliveryState() {
    return this.r.delivery?.estadoEntrega;
  }

  // Estados finales: entregado o cancelado. Ya no admiten preparación ni despacho.
  get isFinal() {
    return (
      this.r.status === 'CANCELADA' ||
      ['ENTREGADA', 'CANCELADA'].includes(this.deliveryState)
    );
  }

  // La lista de preparación solo tiene sentido antes del despacho.
  get showPreparation() {
    return (
      this.paid &&
      !this.isFinal &&
      ['PENDIENTE', 'PREPARADA'].includes(this.deliveryState)
    );
  }

  get canReturn() {
    return this.paid && this.r.status !== 'CANCELADA';
  }

  get paymentMethodLabel() {
    return paymentLabel(this.r.paymentMethod);
  }

  get carriers() {
    return this.m.carriers.map((c) => [c, c]);
  }

  get showDelivery() {
    return this.paid && !this.isFinal && this.next && !this.r.returns.length;
  }

  get deliveryTitle() {
    return (
      { PREPARADA: 'Preparar este pedido', ENVIADA: 'Registrar despacho' }[
        this.next
      ] || 'Confirmar entrega'
    );
  }

  get deliveryButton() {
    return (
      { PREPARADA: 'Marcar preparado', ENVIADA: 'Registrar envío' }[
        this.next
      ] || 'Marcar entregado'
    );
  }

  get deliveryHint() {
    return this.next === 'PREPARADA'
      ? 'Revisa las prendas de la lista antes de continuar.'
      : 'El inventario ya fue descontado al confirmar el pago.';
  }

  get packingRows() {
    return this.r.items.map((l) => ({
      revisado: '☐',
      prenda: l.descripcionProducto,
      SKU: l.skuVendido,
      talla: l.tallaVendida,
      color: l.colorVendido,
      cantidad: l.cantidad,
    }));
  }

  get shownInvoice() {
    return this.invoice || this.r.invoice;
  }

  @action printPacking() {
    printElement(document.getElementById('packing-sheet'));
  }

  @action async delivery(values) {
    const carrier = values.carrier
      ? { carrier: values.carrier, tracking: values.tracking }
      : {};
    await this.workspace.perform('delivery', values, [], () =>
      business.send(
        `/pedidos/${this.id}/entrega`,
        { status: values.status, ...carrier },
        'put',
      ),
    );
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  @action async issueInvoice(values) {
    const result = await this.workspace.perform(
      'issue-invoice',
      values,
      [],
      () =>
        business.send(`/pedidos/${this.id}/factura`, {
          identification: values.identification,
        }),
    );
    this.invoice = result;
    this.workspace.notify('Cambios guardados correctamente.');
    return 'Comprobante listo.';
  }

  @action async registerReturn(values, form) {
    await this.workspace.perform(
      'return',
      values,
      formLines(form),
      (operationKey) =>
        business.send(`/pedidos/${this.id}/devoluciones`, {
          operationKey,
          items: returnedItems(form),
          reason: values.reason,
        }),
    );
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  <template>
    <ModuleHeading @title="Pedido #{{this.id}}" @description={{this.subtitle}}>
      <button type="button" class="ux-secondary" {{on "click" @onBack}}>← Volver
        al listado</button>
    </ModuleHeading>
    <div class="ux-detail-grid">
      <div>
        <section class="ux-card">
          <div class="ux-card-heading">
            <h2>Prendas del pedido</h2>
            {{#if this.showPreparation}}
              <button
                type="button"
                class="ux-secondary"
                {{on "click" this.printPacking}}
              >Imprimir preparación</button>
            {{/if}}
          </div>
          <div class="ux-table">
            <table>
              <thead><tr><th>Prenda / variante</th><th>Cant.</th><th>Base unit.</th><th
                  >Total con IVA</th></tr></thead>
              <tbody>
                {{#each this.items as |l|}}
                  <tr><td><strong>{{l.descripcionProducto}}</strong><small
                      >{{l.skuVendido}}
                        ·
                        {{l.tallaVendida}}
                        /
                        {{l.colorVendido}}</small></td><td
                    >{{l.cantidad}}</td><td>{{money l.unit}}</td><td>{{money
                        l.lineTotal
                      }}</td></tr>
                {{/each}}
              </tbody>
            </table>
          </div>
          <p class="ux-total">Total {{money this.total}}</p>
        </section>
        {{#if this.showPreparation}}
          <section class="ux-card">
            <h2>Preparación</h2>
            {{#each this.r.items as |l|}}
              <label class="ux-check"><input type="checkbox" />
                {{l.cantidad}}
                ×
                {{l.descripcionProducto}}
                ·
                {{l.tallaVendida}}
                /
                {{l.colorVendido}}</label>
            {{/each}}
            <p class="ux-muted">Lista de apoyo para revisar el paquete, no
              modifica el stock.</p>
          </section>
        {{/if}}
        {{#if this.showDelivery}}
          <UxForm
            @op="delivery"
            @title={{this.deliveryTitle}}
            @button={{this.deliveryButton}}
            @onSubmit={{this.delivery}}
          >
            <input type="hidden" name="id" value={{this.id}} />
            <input type="hidden" name="status" value={{this.next}} />
            <p class="ux-wide">Siguiente paso:
              <strong>{{stateLabel this.next}}</strong>.
              {{this.deliveryHint}}</p>
            {{#if (eq this.next "ENVIADA")}}
              <UxSelect
                @name="carrier"
                @label="Transportista"
                @options={{this.carriers}}
              />
              <UxField
                @label="Número de guía"
                @name="tracking"
                required
                minlength="2"
                maxlength="100"
              />
            {{/if}}
          </UxForm>
        {{/if}}
        {{#if this.paid}}
          <UxForm
            @op="issue-invoice"
            @title="Comprobante de este pedido"
            @button="Emitir / consultar comprobante"
            @onSubmit={{this.issueInvoice}}
          >
            <input type="hidden" name="id" value={{this.id}} />
            <UxField
              @label="Cédula (10 dígitos) o RUC (13 dígitos)"
              @name="identification"
              @value={{this.r.buyer.identificacion}}
              required
              {{fieldRule "identification"}}
            />
          </UxForm>
        {{/if}}
        {{#if this.r.returns.length}}
          <section class="ux-card">
            <h2>Devoluciones registradas</h2>
            {{#each this.r.returns as |d|}}
              <p>#{{d.numDevolucionVenta}}
                ·
                {{formatDate d.fecha}}
                ·
                {{d.motivo}}</p>
            {{/each}}
            <LinkTo @route="admin.posventa">Consultar importes y reembolsos</LinkTo>
          </section>
        {{/if}}
        {{#if this.canReturn}}
          <details class="ux-card"><summary>Registrar una devolución</summary>
            {{#if this.paid}}
              <UxForm
                @op="return"
                @title="Registrar prendas devueltas"
                @button="Registrar devolución"
                @onSubmit={{this.registerReturn}}
              >
                <input type="hidden" name="id" value={{this.id}} />
                <p class="ux-wide">Úsalo cuando las prendas ya fueron recibidas
                  e inspeccionadas. Selecciona únicamente las cantidades
                  devueltas ahora.</p>
                {{#each this.r.items as |l|}}
                  <div
                    class="ux-line"
                    data-return-line
                    data-variant={{l.codVariante}}
                  >
                    <strong>{{l.descripcionProducto}}<small>{{l.tallaVendida}}
                        /
                        {{l.colorVendido}}</small></strong>
                    <UxField
                      @label="Unidades recibidas"
                      @name="quantity_{{l.codVariante}}"
                      @type="number"
                      @value="0"
                      min="0"
                      max={{l.cantidad}}
                      step="1"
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
                <UxNote />
              </UxForm>
            {{/if}}
          </details>
        {{/if}}
      </div>
      <aside>
        <section class="ux-card">
          <h2>Comprador y entrega</h2>
          <p><strong>{{if
                this.s.destinatarioNombre
                this.s.destinatarioNombre
                "Cliente"
              }}</strong></p>
          <p>{{this.s.destinatarioCorreo}}</p>
          <p>{{if
              this.r.delivery.telefonoDestinatario
              this.r.delivery.telefonoDestinatario
              "Teléfono pendiente"
            }}</p>
          <p>{{if
              this.s.direccionEntrega
              this.s.direccionEntrega
              "Dirección pendiente"
            }}</p>
          <UxBadge @value={{this.r.delivery.estadoEntrega}} />
          {{#if this.r.delivery.numeroGuia}}
            <p>{{this.r.delivery.transportista}}<br />Guía:
              {{this.r.delivery.numeroGuia}}</p>
          {{/if}}
        </section>
        <section class="ux-card">
          <h2>Pago</h2>
          <UxBadge
            @value={{if
              this.r.payment.estadoPago
              this.r.payment.estadoPago
              "NO_PAGADO"
            }}
          />
          <p>{{this.paymentMethodLabel}}</p>
          {{#if this.r.payment}}
            <p>Importe: {{money (toCents this.r.payment.importe)}}</p>
            <p>Referencia:
              {{if
                this.r.payment.referencia
                this.r.payment.referencia
                "Sin referencia"
              }}</p>
          {{/if}}
          <p class="ux-muted">El pago se confirma automáticamente al finalizar
            la compra (simulación académica, sin dinero real).</p>
        </section>
        <section class="ux-card">
          <h2>Historial</h2>
          <p>Pedido creado · {{formatDate this.s.fechaVenta}}</p>
          {{#if this.r.payment.fechaPago}}
            <p>Pago confirmado · {{formatDate this.r.payment.fechaPago}}</p>
          {{/if}}
          {{#if this.r.delivery.fechaDespacho}}
            <p>Despachado · {{formatDate this.r.delivery.fechaDespacho}}</p>
          {{/if}}
          {{#if this.r.delivery.fechaEntrega}}
            <p>Entregado · {{formatDate this.r.delivery.fechaEntrega}}</p>
          {{/if}}
          <p class="ux-muted">Se muestran las fechas registradas, sin
            reconstruir fechas anteriores.</p>
        </section>
        <div id="ux-invoice-preview">
          {{#if this.invoice}}
            <InvoiceSheet
              @invoice={{this.invoice}}
              @printable={{true}}
              @printLabel="Imprimir / guardar PDF"
            />
          {{/if}}
        </div>
      </aside>
    </div>
    <div id="packing-sheet" hidden>
      <h1>Preparación del pedido #{{this.id}}</h1>
      <p>{{this.s.destinatarioNombre}}
        ·
        {{this.r.delivery.telefonoDestinatario}}</p>
      <p>{{this.s.direccionEntrega}}</p>
      <DataTable @rows={{this.packingRows}} @caption="Contenido del paquete" />
      <p>Lista interna de preparación. No es una factura ni modifica el
        inventario.</p>
    </div>
  </template>
}

function formatDateText(value) {
  return value
    ? new Date(value).toLocaleString('es-EC', {
        timeZone: 'America/Guayaquil',
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Sin registrar';
}

function toCents(value) {
  return Math.round(Number(value) * 100);
}
