import { get } from '@ember/helper';
import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import DataTable from 'frontend/components/ui/data-table';
import { decimal } from 'frontend/utils/labels';

export default class AdminReportes extends Component {
  @service router;
  @service workspace;

  get d() {
    return this.args.model.data;
  }

  get metrics() {
    return [
      ['Variantes', this.d.stock.variantes],
      ['Unidades disponibles', this.d.stock.unidades],
      ['Requieren reposición', this.d.stock.reposicion],
      ['Costo histórico de salidas FIFO', decimal(this.d.costs.costo_fifo)],
    ];
  }

  @action refresh() {
    this.workspace.refreshCurrent();
  }

  <template>
    {{pageTitle "Reportes"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Reportes"
        @description="Datos históricos de la tienda. Actualiza para consultar los últimos movimientos."
      >
        <button
          class="ux-secondary"
          type="button"
          {{on "click" this.refresh}}
        >Actualizar</button>
      </ModuleHeading>
      <div class="metric-grid">
        {{#each this.metrics as |m|}}
          <article class="metric"><span>{{get m "0"}}</span><strong>{{get
                m
                "1"
              }}</strong></article>
        {{/each}}
      </div>
      <DataTable @rows={{this.d.sales}} @caption="Pedidos por estado" />
      <DataTable @rows={{this.d.payments}} @caption="Cobros por estado" />
      <DataTable
        @rows={{this.d.top}}
        @caption="Productos vendidos, antes de devoluciones"
      />
      <p>Los pedidos pendientes no son ingresos. El costo mostrado corresponde a
        salidas de venta, no representa utilidad neta.</p>
    </section>
  </template>
}
