import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import DataTable from 'frontend/components/ui/data-table';
import UxPages from 'frontend/components/ui/ux-pages';
import { table } from 'frontend/utils/business';
import { printElement } from 'frontend/utils/print';

export default class AdminTablas extends Component {
  @service workspace;
  @tracked resource = '';
  @tracked result = null;

  async load(page = 1) {
    try {
      this.result = await table(this.resource, page);
    } catch (error) {
      this.workspace.notify(error.message, true);
    }
  }

  @action search(event) {
    event.preventDefault();
    this.resource = new FormData(event.target).get('resource');
    this.load(1);
  }

  @action goTo(page) {
    this.load(page);
  }

  @action exportCsv() {
    if (this.result) this.workspace.downloadCsv(this.result.data, 'tablas');
  }

  @action print() {
    printElement(document.getElementById('table-print'));
  }

  <template>
    {{pageTitle "Consulta de tablas"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Consulta de tablas"
        @description="Herramienta de supervisión con campos limitados y acceso de solo lectura."
      />
      <h2>Consulta de todas las tablas</h2>
      <p>Los históricos se consultan aquí, sus cambios se realizan desde cada
        operación para conservar la integridad. Las contraseñas nunca se
        muestran.</p>
      <form
        id="table-filter"
        class="business-filter"
        {{on "submit" this.search}}
      >
        <label>Tabla<select name="resource" required>
            <option value="">Seleccionar</option>
            {{#each @model.resources as |name|}}<option
                value={{name}}
              >{{name}}</option>{{/each}}
          </select></label>
        <button class="button" type="submit">Consultar</button>
      </form>
      <div class="business-toolbar">
        <button type="button" {{on "click" this.exportCsv}}>Descargar página CSV</button>
        <button type="button" {{on "click" this.print}}>Imprimir página</button>
      </div>
      <div id="business-results">
        {{#if this.result}}
          <div id="table-print">
            <h1 class="d-none d-print-block">Urban Style · Consulta de
              {{this.resource}}</h1>
            <DataTable @rows={{this.result.data}} @caption={{this.resource}} />
          </div>
          <UxPages
            @pagination={{this.result.pagination}}
            @onPage={{this.goTo}}
          />
        {{/if}}
      </div>
    </section>
  </template>
}
