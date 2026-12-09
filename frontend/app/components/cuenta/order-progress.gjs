import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import formatDate from 'frontend/helpers/format-date';

const STAGES = [
  'Pedido recibido',
  'Pago confirmado',
  'En preparación',
  'Enviado',
  'Entregado',
];

// Seguimiento del pedido: etapas, guía del transportista y fechas.
export default class OrderProgress extends Component {
  get order() {
    return this.args.order;
  }

  get step() {
    const o = this.order;
    return o.status === 'CONFIRMADA'
      ? ({ PENDIENTE: 1, PREPARADA: 2, ENVIADA: 3, ENTREGADA: 4 }[
          o.deliveryStatus
        ] ?? 1)
      : 0;
  }

  get stages() {
    return STAGES.map((label, i) => ({
      label,
      className: i < this.step ? 'done' : i === this.step ? 'current' : '',
      current: i === this.step ? 'step' : undefined,
    }));
  }

  get message() {
    const o = this.order;
    if (o.status === 'PENDIENTE')
      return 'Tu pedido está registrado. Falta confirmar el pago para prepararlo.';
    if (o.deliveryStatus === 'ENTREGADA')
      return 'Tu pedido fue marcado como entregado. Si necesitas ayuda, puedes escribirnos desde esta pantalla.';
    if (o.deliveryStatus === 'ENVIADA')
      return 'Tu paquete ya fue despachado. Consulta su guía a continuación.';
    return 'Estamos avanzando con tu compra. Aquí verás cada cambio registrado.';
  }

  <template>
    {{#if (isCancelled this.order)}}
      <div class="ux-notice">Este pedido fue cancelado.</div>
    {{else}}
      <section class="ux-card">
        <h2>Así va tu pedido</h2>
        <ol class="ux-progress">
          {{#each this.stages as |s|}}
            <li
              class={{s.className}}
              aria-current={{s.current}}
            >{{s.label}}</li>
          {{/each}}
        </ol>
        <p>{{this.message}}</p>
        {{#if this.order.delivery.tracking}}
          <p><strong>{{if
                this.order.delivery.carrier
                this.order.delivery.carrier
                "Transportista"
              }}</strong><br />Guía:
            <span id="customer-tracking">{{this.order.delivery.tracking}}</span>
            <button
              type="button"
              class="ux-link"
              {{on "click" (fn @onCopy this.order.delivery.tracking)}}
            >Copiar guía</button></p>
        {{/if}}
        {{#if this.order.delivery.shippedAt}}
          <p class="ux-muted">Despachado:
            {{formatDate this.order.delivery.shippedAt}}</p>
        {{/if}}
        {{#if this.order.delivery.deliveredAt}}
          <p class="ux-muted">Entregado:
            {{formatDate this.order.delivery.deliveredAt}}</p>
        {{/if}}
        <p class="ux-muted">Actualiza para consultar el último estado. La guía
          se registra manualmente, sin conexión automática con el transportista.</p>
        <button
          type="button"
          class="ux-secondary"
          {{on "click" @onRefresh}}
        >Actualizar seguimiento</button>
      </section>
    {{/if}}
  </template>
}

function isCancelled(order) {
  return order.status === 'CANCELADA';
}
