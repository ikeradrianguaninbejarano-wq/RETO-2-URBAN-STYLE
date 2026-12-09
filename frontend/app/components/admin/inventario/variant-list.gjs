import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import ModuleHeading from 'frontend/components/admin/module-heading';
import FilterForm from 'frontend/components/admin/filter-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxEmpty from 'frontend/components/ui/ux-empty';
import UxPages from 'frontend/components/ui/ux-pages';

const ALERTS = [
  ['', 'Todas'],
  ['low', 'En mínimo o por debajo'],
  ['out', 'Agotadas'],
];

// Variantes con stock vendible, físico y mínimo de reposición.
export default class VariantList extends Component {
  @service router;
  @service workspace;
  alerts = ALERTS;

  get rows() {
    return this.args.result.data.map((r) => ({
      ...r,
      level:
        r.stock === 0
          ? 'Agotada'
          : r.stock <= r.minimum
            ? 'Reponer'
            : 'Disponible',
    }));
  }

  @action refresh() {
    this.workspace.refreshCurrent();
  }

  <template>
    <ModuleHeading
      @title="Inventario"
      @description="Disponibilidad calculada por movimientos, talla y color."
    >
      <button
        class="ux-secondary"
        type="button"
        {{on "click" this.refresh}}
      >Actualizar</button>
    </ModuleHeading>
    <FilterForm @onFilter={{@onFilter}} @onReset={{@onReset}}>
      <UxField
        @label="Buscar prenda o SKU"
        @name="q"
        @type="search"
        @value={{@filters.q}}
      />
      <UxSelect
        @name="alert"
        @label="Disponibilidad"
        @options={{this.alerts}}
        @value={{@filters.alert}}
        @noEmpty={{true}}
      />
    </FilterForm>
    {{#if this.rows.length}}
      <div class="ux-table">
        <table>
          <caption>Variantes de inventario</caption>
          <thead><tr><th>Prenda / SKU</th><th>Talla / color</th><th
              >Vendible</th><th>Físico</th><th>Mínimo</th><th
              >Acción</th></tr></thead>
          <tbody>
            {{#each this.rows as |r|}}
              <tr>
                <td><strong>{{r.name}}</strong><small>{{r.sku}}
                    {{#unless r.active}}· Inactiva{{/unless}}</small></td>
                <td>{{r.size}} / {{r.color}}</td>
                <td><UxBadge @value={{r.level}} /><strong
                  >{{r.stock}}</strong></td>
                <td>{{r.physical}}</td>
                <td>{{r.minimum}}</td>
                <td><button
                    type="button"
                    class="ux-link"
                    {{on "click" (fn @onOpen r.id)}}
                  >Ver lotes y movimientos →</button></td>
              </tr>
            {{/each}}
          </tbody>
        </table>
      </div>
    {{else}}
      <UxEmpty @title="Sin variantes para esta búsqueda" />
    {{/if}}
    <UxPages @pagination={{@result.pagination}} @onPage={{@onPage}} />
  </template>
}
