import Component from '@glimmer/component';
import money from 'frontend/helpers/money';

const METHOD_NAMES = {
  TRANSFERENCIA: 'Transferencia bancaria',
  TARJETA: 'Tarjeta (demostración)',
  EFECTIVO: 'Efectivo (pedido histórico)',
};

// Comprobante de un pedido registrado (artículos, importes y código privado).
export default class OrderReceipt extends Component {
  get r() {
    return this.args.order;
  }

  get date() {
    return new Date(this.r.created_at).toLocaleString('es-EC', {
      timeZone: 'America/Guayaquil',
    });
  }

  get method() {
    const name = this.r.paymentMethod?.name;
    return name ? METHOD_NAMES[name] || name : '';
  }

  get statusText() {
    if (this.r.status === 'PENDIENTE')
      return 'El pedido pendiente no reserva existencias ni confirma el pago.';
    if (this.r.status === 'CONFIRMADA')
      return 'Pedido confirmado. Consulta el seguimiento de entrega desde Mi cuenta.';
    return 'Consulta el estado de tu pedido desde Mi cuenta.';
  }

  get items() {
    return this.r.items.map((row) => ({
      ...row,
      total: row.lineTotal ?? row.price * row.quantity,
    }));
  }

  get originalSubtotal() {
    return this.r.originalSubtotal ?? this.r.subtotal;
  }

  <template>
    <div class="receipt">
      <h2>PEDIDO REGISTRADO.</h2>
      <p>Estado:
        {{this.r.status}}. Pago:
        {{if this.r.paymentStatus this.r.paymentStatus "PENDIENTE"}}.</p>
      {{#if this.r.demoPayment}}
        <p><strong>Estado del pago</strong>
          ·
          {{this.r.demoPayment.status}}
          ·
          {{this.r.demoPayment.reference}}</p>
      {{/if}}
      {{#if this.method}}<p>Método elegido: {{this.method}}.</p>{{/if}}
      <p>{{this.statusText}}</p>
      <p>Fecha: {{this.date}} (hora de Ecuador continental)</p>
      <p>Guarda este código privado para consultar tu pedido en la tienda:</p>
      <code>{{this.r.token}}</code>
      <ul>
        {{#each this.items as |row|}}
          <li>{{row.name}}
            ·
            {{row.size}}
            /
            {{row.color}}
            ×
            {{row.quantity}}
            —
            {{money row.total this.r.currency}}</li>
        {{/each}}
      </ul>
      <p>Subtotal sin descuentos:
        {{money this.originalSubtotal this.r.currency}}</p>
      {{#if this.r.discount}}<p>Descuento aplicado: −{{money
            this.r.discount
            this.r.currency
          }}</p>{{/if}}
      {{#if this.r.coupon}}<p>Cupón aplicado:
          {{this.r.coupon}}
          · Ahorro:
          {{money this.r.couponDiscount this.r.currency}}</p>{{/if}}
      <p>Envío: {{money this.r.shipping this.r.currency}}</p>
      <p class="total">Total: {{money this.r.total this.r.currency}}</p>
    </div>
  </template>
}
