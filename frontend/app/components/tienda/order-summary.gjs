import Component from '@glimmer/component';
import { LinkTo } from '@ember/routing';
import Icon from 'frontend/components/ui/icon';
import money from 'frontend/helpers/money';
import eq from 'frontend/helpers/eq';
import { unitPrice } from 'frontend/utils/pricing';

// Resumen de importes calculado por la tienda (POST /cotizaciones).
export default class OrderSummary extends Component {
  get units() {
    return this.args.rows.reduce((n, row) => n + row.quantity, 0);
  }

  get items() {
    const { rows, amounts } = this.args;
    return rows.map((row) => ({
      ...row,
      lineTotal:
        amounts.items?.find(
          (item) =>
            item.id === row.id &&
            item.size === row.size &&
            item.color === row.color,
        )?.lineTotal ?? unitPrice(row.p) * row.quantity,
    }));
  }

  get pickup() {
    return this.args.deliveryMode === 'RETIRO';
  }

  get hasTax() {
    return Number.isSafeInteger(this.args.amounts.tax);
  }

  <template>
    <p class="eyebrow">RESUMEN / {{this.units}} PRENDAS</p>
    {{#unless @withCheckout}}
      <ul>
        {{#each this.items as |row|}}
          <li>{{row.p.name}}
            ·
            {{row.size}}
            /
            {{row.color}}
            ×
            {{row.quantity}}<br />{{money row.lineTotal}}</li>
        {{/each}}
      </ul>
    {{/unless}}
    <p class="summary-line"><span>Subtotal con IVA, antes de descuentos</span><span
      >{{money @amounts.originalSubtotal}}</span></p>
    {{#if this.hasTax}}
      <p class="summary-line"><span>IVA incluido (informativo)</span><span
        >{{money @amounts.tax}}</span></p>
    {{/if}}
    {{#if @amounts.productDiscount}}
      <p class="summary-line discount-line"><span>Descuento de productos</span><span
        >−{{money @amounts.productDiscount}}</span></p>
    {{/if}}
    {{#if @amounts.couponDiscount}}
      <p class="summary-line discount-line"><span>Cupón
          {{@amounts.coupon}}</span><span>−{{money
            @amounts.couponDiscount
          }}</span></p>
    {{/if}}
    {{#if @amounts.discount}}
      <p class="summary-line"><span>Subtotal con descuentos</span><span>{{money
            @amounts.subtotal
          }}</span></p>
    {{/if}}
    <p class="summary-line"><span>{{if
          this.pickup
          "Retiro en tienda"
          "Envío"
        }}</span>
      <span class={{if (eq @amounts.shipping 0) "shipping-free"}}>{{#if
          (eq @amounts.shipping 0)
        }}GRATUITO{{else}}{{money @amounts.shipping}}{{/if}}</span>
    </p>
    <p class="small">{{if
        this.pickup
        "Retiro en tienda sin costo de envío."
        "Envío gratis desde 100 USD después de descuentos. Por debajo: 5 USD."
      }}</p>
    <p class="summary-line total-line"><span>Total</span><span
        data-order-total={{@amounts.total}}
      >{{money @amounts.total}}</span></p>
    <p class="small">Precios con IVA incluido (15 %). Cotización calculada por
      la tienda.</p>
    {{#if @withCheckout}}
      <LinkTo class="button" @route="cliente.checkout">FINALIZAR COMPRA
        <Icon @name="81003" /></LinkTo>
    {{/if}}
    <p class="summary-lock"><Icon @name="d5407" />
      Pedido pendiente de pago; sin reserva de stock</p>
  </template>
}
