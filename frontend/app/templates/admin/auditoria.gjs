import Component from '@glimmer/component';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import FilterForm from 'frontend/components/admin/filter-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import DataTable from 'frontend/components/ui/data-table';
import UxPages from 'frontend/components/ui/ux-pages';
import { auditRows, MODULE_NAMES } from 'frontend/utils/reports';

// Historial de operaciones: quién hizo qué, cuándo y sobre qué registro.
export default class AdminAuditoria extends Component {
  get result() {
    return this.args.model.result;
  }

  get rows() {
    return auditRows(this.result.data);
  }

  get modules() {
    return (this.result.modules || []).map((m) => [m, MODULE_NAMES[m] || m]);
  }

  get people() {
    return [
      ['0', 'Cliente (sin sesión)'],
      ...(this.result.people || []).map((p) => [String(p.id), p.name]),
    ];
  }

  <template>
    {{pageTitle "Auditoría"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Historial de operaciones"
        @description="Registro de quién hizo cada acción y cuándo: pedidos, entregas, facturas, compras, inventario y catálogos. Sirve para revisar responsables y aclarar incidencias; los datos privados no se muestran."
      />
      <FilterForm
        @onFilter={{@controller.filter}}
        @onReset={{@controller.reset}}
      >
        <UxSelect
          @name="status"
          @label="Módulo"
          @options={{this.modules}}
          @value={{@controller.status}}
          required={{false}}
        />
        <UxSelect
          @name="q"
          @label="Usuario"
          @options={{this.people}}
          @value={{@controller.q}}
          required={{false}}
        />
        <UxField
          @label="Desde"
          @name="from"
          @type="date"
          @value={{@controller.from}}
        />
        <UxField
          @label="Hasta"
          @name="to"
          @type="date"
          @value={{@controller.to}}
        />
      </FilterForm>
      <DataTable @rows={{this.rows}} @caption="Operaciones registradas" />
      <UxPages
        @pagination={{this.result.pagination}}
        @onPage={{@controller.goTo}}
      />
    </section>
  </template>
}
