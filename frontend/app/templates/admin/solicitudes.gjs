import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxEmpty from 'frontend/components/ui/ux-empty';
import UxPages from 'frontend/components/ui/ux-pages';
import formatDate from 'frontend/helpers/format-date';
import * as business from 'frontend/utils/business';

const STATUS = [
  ['EN_REVISION', 'En revisión'],
  ['RESUELTA', 'Resuelta'],
];

// Consultas de clientes: responder y abrir el pedido relacionado.
export default class AdminSolicitudes extends Component {
  @service session;
  @service workspace;
  @service router;
  @tracked selected = null;
  status = STATUS;

  get canOpenOrder() {
    return this.session.can('orders');
  }

  get selectedStatus() {
    return this.selected?.status === 'RESUELTA' ? 'RESUELTA' : 'EN_REVISION';
  }

  @action answer(request) {
    const form = document.querySelector('[data-ux-op="respond-request"]');
    const draft = form?.elements.response.value;
    if (
      this.workspace.dirty &&
      draft &&
      !window.confirm(
        'Hay una respuesta sin enviar. ¿Descartarla para atender esta consulta?',
      )
    )
      return;
    this.selected = request;
    if (form) {
      form.elements.response.value = '';
      form.elements.response.focus();
    }
  }

  @action openOrder(id) {
    this.router.transitionTo('admin.pedidos', { queryParams: { id } });
  }

  @action async respond(values) {
    await this.workspace.perform('respond-request', values, [], () =>
      business.send(`/solicitudes/${Number(values.id)}/responder`, {
        status: values.status,
        response: values.response,
      }),
    );
    this.selected = null;
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  <template>
    {{pageTitle "Solicitudes de clientes"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Consultas de clientes"
        @description="Las respuestas aparecen en la cuenta del comprador."
      />
      <div class="request-list">
        {{#each @model.result.data as |r|}}
          <article class="ux-card">
            <div class="ux-card-heading">
              <h2>Consulta #{{r.codMensaje}} · {{r.motivo}}</h2>
              <UxBadge @value={{r.status}} />
            </div>
            <p>{{r.nombre}} · {{formatDate r.fechaEnvio}}</p>
            <p class="ux-message">{{r.mensaje}}</p>
            {{#if r.response}}
              <div class="ux-reply"><strong>Respuesta</strong><p
                >{{r.response}}</p></div>
            {{/if}}
            <div class="ux-actions">
              <button
                type="button"
                class="ux-secondary"
                {{on "click" (fn this.answer r)}}
              >Responder</button>
              {{#if r.orderId}}
                {{#if this.canOpenOrder}}
                  <button
                    type="button"
                    class="ux-link"
                    {{on "click" (fn this.openOrder r.orderId)}}
                  >Abrir pedido #{{r.orderId}}</button>
                {{else}}
                  <span>Pedido relacionado #{{r.orderId}}</span>
                {{/if}}
              {{/if}}
            </div>
          </article>
        {{else}}
          <UxEmpty @title="Sin consultas para tu área" />
        {{/each}}
      </div>
      <UxPages
        @pagination={{@model.result.pagination}}
        @onPage={{@controller.goTo}}
      />
      <UxForm
        @op="respond-request"
        @title="Enviar una nueva respuesta"
        @button="Enviar respuesta"
        @onSubmit={{this.respond}}
      >
        <UxField
          @label="Solicitud seleccionada"
          @name="id"
          @type="number"
          @value={{this.selected.codMensaje}}
          required
          min="1"
          readonly
        />
        <UxSelect
          @name="status"
          @label="Estado"
          @options={{this.status}}
          @value={{this.selectedStatus}}
          @noEmpty={{true}}
        />
        <label class="ux-field ux-wide">Nueva respuesta<textarea
            name="response"
            minlength="5"
            maxlength="350"
            required
            placeholder={{if
              this.selected
              "Escribe una nueva respuesta para esta consulta"
            }}
          ></textarea></label>
      </UxForm>
    </section>
  </template>
}
