import Component from '@glimmer/component';
import { label, cellValue } from 'frontend/utils/labels';

// Tabla genérica para consultas del panel (columnas tomadas de la primera fila).
export default class DataTable extends Component {
  get keys() {
    return this.args.rows?.length ? Object.keys(this.args.rows[0]) : [];
  }

  get caption() {
    return this.args.caption || 'Registros';
  }

  get body() {
    return (this.args.rows || []).map((row) =>
      this.keys.map((key) => cellValue(row[key])),
    );
  }

  get headers() {
    return this.keys.map(label);
  }

  <template>
    {{#if @rows.length}}
      <div
        class="table-scroll"
        tabindex="0"
        role="region"
        aria-label="{{this.caption}}; desplazamiento horizontal"
      >
        <table>
          <caption>{{this.caption}}</caption>
          <thead><tr>{{#each this.headers as |h|}}<th
                  scope="col"
                >{{h}}</th>{{/each}}</tr></thead>
          <tbody>
            {{#each this.body as |cells|}}
              <tr>{{#each cells as |cell|}}<td>{{cell}}</td>{{/each}}</tr>
            {{/each}}
          </tbody>
        </table>
      </div>
    {{else}}
      <p class="empty-state">No hay registros para esta consulta</p>
    {{/if}}
  </template>
}
