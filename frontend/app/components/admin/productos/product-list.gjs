import Component from '@glimmer/component';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import ModuleHeading from 'frontend/components/admin/module-heading';
import FilterForm from 'frontend/components/admin/filter-form';
import ProductForm from 'frontend/components/admin/productos/product-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxEmpty from 'frontend/components/ui/ux-empty';
import UxPages from 'frontend/components/ui/ux-pages';
import money from 'frontend/helpers/money';

const ACTIVE = [
  ['all', 'Todos'],
  ['true', 'Activos'],
  ['false', 'Inactivos'],
];

// Productos con búsqueda, estado de publicación y creación de fichas.
export default class ProductList extends Component {
  @service workspace;
  active = ACTIVE;

  get rows() {
    const m = this.workspace.metadata;
    return this.args.result.data.map((r) => ({
      ...r,
      category:
        m.categories.find((c) => c.codCategoria === r.codCategoria)?.nombre ||
        '',
      brand: m.brands.find((c) => c.codMarca === r.codMarca)?.nombre || '',
      base: Math.round(Number(r.precioVenta) * 100),
      state: r.activo ? 'Activo' : 'Inactivo',
    }));
  }

  get activeFilter() {
    return this.args.filters.active || 'all';
  }

  <template>
    <ModuleHeading
      @title="Productos"
      @description="Prepara la ficha, las fotografías y las variantes antes de publicar."
    />
    <FilterForm @onFilter={{@onFilter}} @onReset={{@onReset}}>
      <UxField
        @label="Buscar producto"
        @name="q"
        @type="search"
        @value={{@filters.q}}
      />
      <UxSelect
        @name="active"
        @label="Publicación"
        @options={{this.active}}
        @value={{this.activeFilter}}
        @noEmpty={{true}}
      />
    </FilterForm>
    <details class="ux-card"><summary>Crear producto</summary><ProductForm
      /></details>
    {{#if this.rows.length}}
      <div class="ux-table">
        <table>
          <thead><tr><th>Producto</th><th>Categoría / marca</th><th>Base USD</th><th
              >Estado</th><th>Acción</th></tr></thead>
          <tbody>
            {{#each this.rows as |r|}}
              <tr>
                <td><strong>{{r.nombre}}</strong><small
                  >#{{r.codProducto}}</small></td>
                <td>{{r.category}}<small>{{r.brand}}</small></td>
                <td>{{money r.base}}</td>
                <td><UxBadge @value={{r.state}} /></td>
                <td><button
                    type="button"
                    class="ux-link"
                    {{on "click" (fn @onOpen r.codProducto)}}
                  >Editar ficha →</button></td>
              </tr>
            {{/each}}
          </tbody>
        </table>
      </div>
    {{else}}
      <UxEmpty @title="Sin productos para esta búsqueda" />
    {{/if}}
    <UxPages @pagination={{@result.pagination}} @onPage={{@onPage}} />
  </template>
}
