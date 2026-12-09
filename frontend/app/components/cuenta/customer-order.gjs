import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import OrderProgress from 'frontend/components/cuenta/order-progress';
import OrderReceipt from 'frontend/components/cuenta/order-receipt';
import InvoiceSheet from 'frontend/components/cuenta/invoice-sheet';
import RequestForm from 'frontend/components/cuenta/request-form';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import fieldRule from 'frontend/modifiers/field-rule';
import money from 'frontend/helpers/money';
import formatDate from 'frontend/helpers/format-date';
import eq from 'frontend/helpers/eq';
import { api } from 'frontend/utils/api';
import * as business from 'frontend/utils/business';
import {
  findOrder,
  pendingOrderCode,
  cancelOrder,
} from 'frontend/utils/orders';
import { paymentLabel } from 'frontend/utils/checkout';
import { accountKey } from 'frontend/utils/session';
import { readSession, removeSession } from 'frontend/utils/storage';

// "Tu pedido": seguimiento, resumen del pago, factura, ayuda y (pedidos antiguos) cancelación.
export default class CustomerOrder extends Component {
  @service feedback;
  @tracked order = null;
  @tracked afterSale = {};
  @tracked invoice = null;
  @tracked invoiceError = '';
  @tracked invoiceLoading = false;
  @tracked busy = false;
  @tracked copied = '';
  code = '';

  start = modifier(() => {
    Promise.resolve().then(() => this.openSaved());
  });

  async openSaved() {
    const lookupKey = accountKey('urban-order-lookup');
    const selected = readSession(lookupKey);
    const token =
      selected ||
      pendingOrderCode() ||
      readSession(accountKey('urban-order-token'));
    if (typeof token !== 'string' || !token) return;
    try {
      await this.render(token);
      if (selected) removeSession(lookupKey);
    } catch (error) {
      this.feedback.show(error.message, true);
    }
  }

  async render(token) {
    const order = await findOrder(token);
    this.code = token;
    this.invoice = null;
    this.invoiceError = '';
    let afterSale = {};
    try {
      afterSale = await api.get(`/pedidos/${token}/posventa`);
    } catch {
      /* La información adicional es opcional. */
    }
    this.order = order;
    this.afterSale = afterSale || {};
    if (order.status === 'CONFIRMADA') await this.loadInvoice();
  }

  async loadInvoice() {
    this.invoiceLoading = true;
    try {
      this.invoice = await business.orderInvoice(this.code);
    } catch (error) {
      if (error.status === 404 && this.afterSale.identification) {
        try {
          this.invoice = await business.issueInvoice(
            this.code,
            this.afterSale.identification,
          );
        } catch (issueError) {
          this.invoiceError = issueError.message;
        }
      } else if (error.status !== 404) this.invoiceError = error.message;
    } finally {
      this.invoiceLoading = false;
    }
  }

  @action async lookup(event) {
    event.preventDefault();
    try {
      await this.render(event.target.elements.token.value.trim());
    } catch (error) {
      this.feedback.show(error.message, true);
    }
  }

  @action async refresh() {
    try {
      this.busy = true;
      await this.render(this.code);
    } catch (error) {
      this.feedback.show(error.message, true);
    } finally {
      this.busy = false;
    }
  }

  @action async cancel() {
    if (
      !window.confirm(
        '¿Cancelar este pedido pendiente? Si ya transferiste, consulta primero con la tienda.',
      )
    )
      return;
    try {
      this.busy = true;
      await cancelOrder(this.code);
      await this.render(this.code);
    } catch (error) {
      this.feedback.show(error.message, true);
    } finally {
      this.busy = false;
    }
  }

  @action async issue(data) {
    this.invoice = await business.issueInvoice(this.code, data.identification);
    this.invoiceError = '';
    return 'Factura emitida.';
  }

  @action async copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      this.copied = 'Copiado.';
    } catch {
      this.copied =
        'No se pudo copiar. Selecciona el texto y cópialo manualmente.';
    }
  }

  <template>
    <div id="order" {{this.start}}>
      {{#if this.order}}
        <div class="ux-heading">
          <div>
            <p class="eyebrow">TU COMPRA / URBAN STYLE</p>
            <h1>Pedido #{{this.order.id}}</h1>
            <p>{{formatDate this.order.created_at}}</p>
          </div>
          <LinkTo class="ux-secondary" @route="cliente.mi-cuenta">← Mis pedidos</LinkTo>
        </div>
        <p
          id="customer-feedback"
          role="status"
          aria-live="polite"
        >{{this.copied}}</p>
        <OrderProgress
          @order={{this.order}}
          @onRefresh={{this.refresh}}
          @onCopy={{this.copy}}
        />
        <div class="ux-detail-grid">
          <div>
            <OrderReceipt @order={{this.order}} />
            {{#if this.order.payment}}
              <section class="ux-card" id="order-payment">
                <h2>Pago</h2>
                <dl>
                  <div><dt>Método</dt><dd>{{paymentLabel
                        this.order.paymentMethod
                      }}{{#if this.order.payment.last4}}
                        · terminada en
                        {{this.order.payment.last4}}{{/if}}</dd></div>
                  <div><dt>Importe</dt><dd>{{money
                        this.order.payment.amount
                      }}</dd></div>
                  <div><dt>Referencia</dt><dd
                    >{{this.order.payment.reference}}</dd></div>
                  <div><dt>Estado</dt><dd><UxBadge
                        @value={{this.order.payment.status}}
                      /></dd></div>
                </dl>
              </section>
            {{/if}}
            <section class="ux-card">
              <h2>Entrega a domicilio</h2>
              <p>{{this.order.destination.name}}</p>
              <p>{{this.order.destination.address}}</p>
              <p>{{this.order.destination.phone}}</p>
            </section>
            {{#if this.afterSale.returns.length}}
              <section class="ux-card">
                <h2>Devoluciones y reembolsos</h2>
                {{#each this.afterSale.returns as |r|}}
                  <p>Devolución #{{r.id}} · <UxBadge @value={{r.status}} /></p>
                  <p>Importe reconocido:
                    {{money r.recognized}}
                    · Reembolsado:
                    {{money r.refunded}}</p>
                {{/each}}
                <p>Situación del pago:
                  <UxBadge @value={{this.order.paymentStatus}} /></p>
              </section>
            {{/if}}
          </div>
          <aside>
            {{#if (eq this.order.status "CONFIRMADA")}}
              <section class="ux-card">
                <h2>Tu factura</h2>
                <div id="customer-invoice">
                  {{#if this.invoice}}
                    <InvoiceSheet
                      @invoice={{this.invoice}}
                      @printable={{true}}
                    />
                  {{else if this.invoiceLoading}}
                    Consultando comprobante…
                  {{else}}
                    {{#if this.invoiceError}}
                      <div
                        class="ux-notice ux-error"
                        role="alert"
                      >{{this.invoiceError}}</div>
                    {{/if}}
                    <UxForm
                      @op="customer-invoice"
                      @title="Emitir mi factura"
                      @button="Emitir factura"
                      @onSubmit={{this.issue}}
                    >
                      <UxField
                        @label="Cédula (10 dígitos) o RUC (13 dígitos)"
                        @name="identification"
                        @value={{this.afterSale.identification}}
                        required
                        {{fieldRule "identification"}}
                      />
                    </UxForm>
                  {{/if}}
                </div>
              </section>
            {{/if}}
            <details class="ux-card ux-help-form"><summary>Ayuda con este pedido</summary>
              <RequestForm @orderId={{this.order.id}} />
            </details>
            {{#if (eq this.order.status "PENDIENTE")}}
              <section class="ux-card">
                <h2>¿Cambiaste de idea?</h2>
                <p>Puedes cancelar mientras el pedido siga pendiente y sin pago
                  aprobado.</p>
                <button
                  type="button"
                  class="ux-link"
                  disabled={{this.busy}}
                  {{on "click" this.cancel}}
                >Cancelar pedido</button>
              </section>
            {{/if}}
          </aside>
        </div>
      {{else}}
        <p class="ux-notice">Abre un pedido desde
          <LinkTo @route="cliente.mi-cuenta">Mi cuenta</LinkTo>
          o utiliza el código privado en el formulario de consulta.</p>
      {{/if}}
    </div>
    <details><summary>Consultar otro pedido</summary>
      <form id="lookup" {{on "submit" this.lookup}}>
        <label for="token">Código del pedido</label>
        <input
          name="token"
          id="token"
          pattern="[a-f0-9]{48}"
          minlength="48"
          maxlength="48"
          required
          spellcheck="false"
          aria-describedby="token-help"
        />
        <p id="token-help">Pega los 48 caracteres que recibiste al confirmar. El
          código permite consultar el pedido en la tienda. Consérvalo en
          privado.</p>
        <button class="button dark" type="submit">CONSULTAR PEDIDO</button>
      </form>
    </details>
  </template>
}
