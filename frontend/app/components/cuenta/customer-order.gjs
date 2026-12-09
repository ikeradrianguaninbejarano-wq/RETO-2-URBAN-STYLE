import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import OrderProgress from 'frontend/components/cuenta/order-progress';
import OrderReceipt from 'frontend/components/cuenta/order-receipt';
import CardWallet from 'frontend/components/cuenta/card-wallet';
import TransferFields from 'frontend/components/cuenta/transfer-fields';
import InvoiceSheet from 'frontend/components/cuenta/invoice-sheet';
import RequestForm from 'frontend/components/cuenta/request-form';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import money from 'frontend/helpers/money';
import formatDate from 'frontend/helpers/format-date';
import eq from 'frontend/helpers/eq';
import { api } from 'frontend/utils/api';
import * as experience from 'frontend/utils/experience';
import * as business from 'frontend/utils/business';
import {
  findOrder,
  pendingOrderCode,
  cancelOrder,
} from 'frontend/utils/orders';
import { payDemo } from 'frontend/utils/demo-payment';
import { paymentDetails } from 'frontend/utils/cards';
import { accountKey } from 'frontend/utils/session';
import { readSession, removeSession } from 'frontend/utils/storage';
import { transferAccount } from 'frontend/utils/store-payment';

// "Tu pedido": seguimiento, pago pendiente, factura, ayuda y cancelación.
export default class CustomerOrder extends Component {
  @service feedback;
  @tracked order = null;
  @tracked settings = {};
  @tracked afterSale = {};
  @tracked invoice = null;
  @tracked invoiceError = '';
  @tracked invoiceLoading = false;
  @tracked payResult = '';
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
    let settings = {};
    let afterSale = {};
    try {
      [settings, afterSale] = await Promise.all([
        experience.settings(),
        api.get(`/pedidos/${token}/posventa`),
      ]);
    } catch {
      /* La información adicional es opcional. */
    }
    this.order = order;
    this.settings = settings || {};
    this.afterSale = afterSale || {};
    this.payResult = '';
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

  get bank() {
    return this.settings?.transfer || transferAccount;
  }

  get showTransfer() {
    return (
      this.order.status === 'PENDIENTE' &&
      this.order.paymentMethod?.name === 'TRANSFERENCIA'
    );
  }

  get demoMethod() {
    const name = this.order.paymentMethod?.name;
    return this.order.status === 'PENDIENTE' &&
      ['TARJETA', 'TRANSFERENCIA'].includes(name)
      ? name
      : null;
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

  @action async pay(event) {
    event.preventDefault();
    if (this.busy) return;
    this.busy = true;
    try {
      const method = this.demoMethod;
      await payDemo(
        this.code,
        method === 'TRANSFERENCIA' ? 'demo_transfer' : 'demo_approved',
        paymentDetails(event.target, method),
      );
      await this.render(this.code);
    } catch (error) {
      this.payResult = error.message;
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
        {{#if this.showTransfer}}
          <section class="ux-card ux-transfer">
            <h2>Completa tu transferencia</h2>
            <p>Importe del pedido:
              <strong>{{money this.order.total}}</strong></p>
            <dl>
              <div><dt>Banco</dt><dd>{{this.bank.bank}}</dd></div>
              <div><dt>Titular</dt><dd>{{this.bank.holder}}</dd></div>
              <div><dt>{{this.bank.type}}</dt><dd>{{this.bank.account}}
                  <button
                    type="button"
                    {{on "click" (fn this.copy this.bank.account)}}
                  >Copiar cuenta</button></dd></div>
            </dl>
            <p>Referencia de tu compra:
              <strong>Pedido #{{this.order.id}}</strong>
              <button
                class="ux-link"
                type="button"
                {{on "click" (fn this.copy (concatOrder this.order.id))}}
              >Copiar</button></p>
            <p>Después de transferir, informa la referencia del comprobante
              mediante la consulta de este pedido. El personal verificará el
              ingreso antes de confirmarlo.</p>
            <p class="ux-muted">El pedido pendiente no reserva stock. Informar
              un pago no lo aprueba automáticamente.</p>
          </section>
        {{/if}}
        <div class="ux-detail-grid">
          <div>
            <OrderReceipt @order={{this.order}} />
            {{#if this.demoMethod}}
              <form
                class="checkout-form"
                data-payment-method={{this.demoMethod}}
                {{on "submit" this.pay}}
              >
                {{#if (eq this.demoMethod "TRANSFERENCIA")}}
                  <TransferFields />
                {{else}}
                  <CardWallet />
                {{/if}}
                <button
                  type="submit"
                  class="button"
                  disabled={{this.busy}}
                >CONFIRMAR PAGO</button>
                <p class="form-result" role="status">{{this.payResult}}</p>
              </form>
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
                        @label="Identificación del comprador"
                        @name="identification"
                        @value={{this.afterSale.identification}}
                        required
                        pattern="[A-Za-z0-9\-]{5,30}"
                        maxlength="30"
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

function concatOrder(id) {
  return `Pedido #${id}`;
}
