import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import focusOn from 'frontend/modifiers/focus-on';
import BankDetails from 'frontend/components/cuenta/bank-details';
import OrderReceipt from 'frontend/components/cuenta/order-receipt';
import money from 'frontend/helpers/money';
import { paymentLabel } from 'frontend/utils/checkout';
import { accountKey } from 'frontend/utils/session';
import { writeSession } from 'frontend/utils/storage';

// Pantalla final de la compra con el estado del pago y acceso al pedido.
export default class PurchaseComplete extends Component {
  @service router;
  @service feedback;

  get order() {
    return this.args.order;
  }

  get paid() {
    return this.order.paymentStatus === 'PAGADO';
  }

  get paymentTitle() {
    const o = this.order;
    if (o.demoPayment?.status === 'APROBADO' || o.paymentStatus === 'PAGADO')
      return 'PAGO EXITOSO';
    if (o.paymentStatus === 'SIN_COBRO') return 'PEDIDO SIN COBRO';
    return 'PAGO PENDIENTE';
  }

  get paymentText() {
    const o = this.order;
    if (o.paymentMethod?.name === 'TARJETA') {
      if (o.demoPayment?.status === 'RECHAZADO')
        return 'No se pudo aprobar el pago. Puedes reintentar desde Ver mi pedido.';
      return o.demoPayment?.status === 'PENDIENTE'
        ? 'El pago está pendiente.'
        : '';
    }
    return this.paid
      ? 'Transferencia de demostración confirmada. Tu pedido está listo para preparación.'
      : 'La transferencia está pendiente de confirmación.';
  }

  get showBank() {
    return this.order.paymentMethod?.name === 'TRANSFERENCIA' && !this.paid;
  }

  get method() {
    return paymentLabel(this.order.paymentMethod);
  }

  // Abre el pedido sin poner su código privado en la URL.
  @action openOrder(event) {
    event.preventDefault();
    const key = accountKey('urban-order-lookup');
    if (!key || !writeSession(key, this.order.token)) {
      this.feedback.fail(
        new Error(
          'Permite sessionStorage para abrir el comprobante sin exponer su código en la dirección.',
        ),
      );
      return;
    }
    this.router.transitionTo('cliente.pedido');
  }

  <template>
    <div class="purchase-complete">
      <p class="eyebrow">URBAN STYLE / PEDIDO #{{this.order.id}}</p>
      <h1 {{focusOn}}>{{if this.paid "PEDIDO EXITOSO" "PEDIDO REGISTRADO"}}</h1>
      <p>Hemos registrado tu pedido. Puedes seguir su estado desde Mi cuenta.</p>
      <div class="purchase-complete-info">
        <span>{{this.paymentTitle}}</span>
        <strong>{{money this.order.total}}</strong>
        <p>{{this.method}}</p>
        <p>{{this.paymentText}}</p>
      </div>
      {{#if this.showBank}}<BankDetails />{{/if}}
      <p class="invoice-next">{{if
          this.paid
          "Tu factura está disponible para emitir y descargar desde Ver mi pedido o Mi cuenta → Mis facturas."
          "Cuando se confirme el pago podrás emitir y descargar tu factura desde Ver mi pedido o Mi cuenta → Mis facturas."
        }}</p>
      <div class="purchase-actions">
        <a class="button" href="#" {{on "click" this.openOrder}}>VER MI PEDIDO</a>
        <LinkTo @route="catalogo">Seguir comprando</LinkTo>
      </div>
      <details><summary>Ver artículos e importes del pedido</summary><OrderReceipt
          @order={{this.order}}
        /></details>
    </div>
  </template>
}
