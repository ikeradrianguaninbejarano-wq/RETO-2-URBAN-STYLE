import Component from '@glimmer/component';
import formatDate from 'frontend/helpers/format-date';
import stateLabel from 'frontend/helpers/state-label';

// Historial de respuestas de la tienda a una consulta.
export default class RequestReplies extends Component {
  get history() {
    const r = this.args.request;
    const rows = r.responseHistory?.length
      ? r.responseHistory
      : r.response
        ? [{ response: r.response, date: r.responseDate, status: r.status }]
        : [];
    return rows.map((reply, index) => ({
      ...reply,
      title:
        index === rows.length - 1
          ? 'Última respuesta de Urban Style'
          : 'Respuesta de Urban Style',
    }));
  }

  <template>
    {{#if this.history.length}}
      <div
        class="request-replies"
        role="region"
        aria-label="Historial de respuestas"
      >
        {{#each this.history as |reply|}}
          <div class="ux-reply"><strong>{{reply.title}}</strong>
            <p class="ux-message">{{reply.response}}</p>
            <small>{{#if reply.date}}{{formatDate reply.date}}{{/if}}
              ·
              {{stateLabel reply.status}}</small></div>
        {{/each}}
      </div>
    {{else}}
      <p class="ux-muted">Tu consulta fue recibida. Aquí aparecerá la respuesta.</p>
    {{/if}}
  </template>
}
