import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import DataTable from 'frontend/components/ui/data-table';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxNote from 'frontend/components/ui/ux-note';
import money from 'frontend/helpers/money';
import formatDate from 'frontend/helpers/format-date';
import * as business from 'frontend/utils/business';
import { toCents } from 'frontend/utils/business-data';

// Una devolución con sus prendas, importes y (administración) registro del reembolso.
export default class ReturnCard extends Component {
  @service workspace;
  @service session;

  get r() {
    return this.args.item;
  }

  get m() {
    return this.workspace.metadata;
  }

  get rows() {
    return this.r.items.map((l) => ({
      SKU:
        this.m.variants.find((v) => v.codVariante === l.codVariante)?.sku ||
        l.codVariante,
      cantidad: l.cantidad,
      condicion: l.condicion,
      importeReconocidoUSD: l.importeReconocido,
    }));
  }

  get isAdmin() {
    return this.session.user.roles.includes('admin');
  }

  get remaining() {
    return (this.r.remaining / 100).toFixed(2);
  }

  get accounts() {
    return this.m.accounts.map((r) => [r.codCuentaFinanciera, r.nombre]);
  }

  @action async refund(values) {
    await this.workspace.perform('refund', values, [], (operationKey) =>
      business.send(`/pedidos/${this.r.orderId}/reembolsos`, {
        operationKey,
        returnId: Number(values.returnId),
        accountId: Number(values.accountId),
        amount: toCents(values.amount),
        reference: values.reference,
        reason: values.reason,
      }),
    );
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  <template>
    <section class="ux-card">
      <div class="ux-card-heading">
        <div>
          <h2>Devolución #{{this.r.id}}</h2>
          <p>Pedido #{{this.r.orderId}}
            ·
            {{if this.r.buyer this.r.buyer "Cliente"}}
            ·
            {{formatDate this.r.date}}</p>
        </div>
        <button
          class="ux-link"
          type="button"
          {{on "click" (fn @onOpenOrder this.r.orderId)}}
        >Abrir pedido →</button>
      </div>
      <p>{{this.r.reason}}</p>
      <DataTable @rows={{this.rows}} @caption="Prendas devueltas" />
      <div class="ux-totals">
        <span>Reconocido <strong>{{money this.r.recognized}}</strong></span>
        <span>Reembolsos registrados
          <strong>{{money this.r.refunded}}</strong></span>
        <span>Saldo <strong>{{money this.r.remaining}}</strong></span>
      </div>
      {{#if (positive this.r.remaining)}}
        {{#if this.isAdmin}}
          <details><summary>Registrar dinero ya reembolsado</summary>
            <UxForm
              @op="refund"
              @title="Reembolso de la devolución #{{this.r.id}}"
              @button="Registrar reembolso"
              @onSubmit={{this.refund}}
            >
              <input type="hidden" name="id" value={{this.r.orderId}} />
              <input type="hidden" name="returnId" value={{this.r.id}} />
              <UxSelect
                @name="accountId"
                @label="Cuenta receptora"
                @options={{this.accounts}}
              />
              <UxField
                @label="Importe USD"
                @name="amount"
                @type="number"
                @value={{this.remaining}}
                min="0.01"
                max={{this.remaining}}
                step="0.01"
                required
              />
              <UxField
                @label="Referencia del reembolso"
                @name="reference"
                required
                minlength="3"
                maxlength="100"
              />
              <UxNote />
            </UxForm>
          </details>
        {{else}}
          <p class="ux-notice">Administración debe revisar el reembolso
            pendiente.</p>
        {{/if}}
      {{/if}}
    </section>
  </template>
}

function positive(value) {
  return value > 0;
}
