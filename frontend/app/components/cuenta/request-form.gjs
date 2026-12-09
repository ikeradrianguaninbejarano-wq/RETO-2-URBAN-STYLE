import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { LinkTo } from '@ember/routing';
import { hash } from '@ember/helper';
import UxForm from 'frontend/components/ui/ux-form';
import UxSelect from 'frontend/components/ui/ux-select';
import { customerRequest } from 'frontend/utils/experience';

// Consulta del cliente a la tienda (general o sobre un pedido).
export default class RequestForm extends Component {
  @tracked sent = null;

  get subjects() {
    return this.args.orderId
      ? [
          ['Mi pedido', 'Mi pedido'],
          ['Devoluciones', 'Solicitar devolución'],
          ['Tallas', 'Tallas y ajuste'],
        ]
      : [
          ['Consulta general', 'Consulta general'],
          ['Tallas', 'Tallas y ajuste'],
        ];
  }

  get title() {
    return this.args.orderId
      ? `Ayuda con el pedido #${this.args.orderId}`
      : 'Enviar una consulta';
  }

  @action async send(data) {
    const result = await customerRequest({
      subject: data.subject,
      message: data.message,
      ...(this.args.orderId ? { orderId: Number(this.args.orderId) } : {}),
    });
    this.sent = result.id;
    this.args.onSent?.();
    return '';
  }

  <template>
    <UxForm
      @op="customer-request"
      @title={{this.title}}
      @button="Enviar consulta"
      @reset={{true}}
      @onSubmit={{this.send}}
    >
      <UxSelect
        @name="subject"
        @label="¿En qué te ayudamos?"
        @options={{this.subjects}}
      />
      <label class="ux-field ux-wide">Cuéntanos lo que necesitas<textarea
          name="message"
          minlength="10"
          maxlength="1500"
          required
          placeholder="Incluye la prenda, talla y cantidad si corresponde"
        ></textarea></label>
      <p class="ux-muted ux-wide">Recibirás la respuesta en Mis consultas.
        Solicitar una devolución no modifica el inventario ni confirma un
        reembolso.</p>
      {{#if this.sent}}
        <div class="ux-notice ux-wide" role="status">Consulta #{{this.sent}}
          enviada. Puedes ver la respuesta en
          <LinkTo
            @route="cliente.mi-cuenta"
            @query={{hash vista="consultas"}}
          >Mis consultas</LinkTo>.</div>
      {{/if}}
    </UxForm>
  </template>
}
