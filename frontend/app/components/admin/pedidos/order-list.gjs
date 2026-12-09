import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import ModuleHeading from 'frontend/components/admin/module-heading';
import FilterForm from 'frontend/components/admin/filter-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxEmpty from 'frontend/components/ui/ux-empty';
import UxPages from 'frontend/components/ui/ux-pages';
import money from 'frontend/helpers/money';
import formatDate from 'frontend/helpers/format-date';

const STATUS = [
  ['', 'Todos'],
  ['PENDIENTE', 'Pendientes de pago'],
  ['CONFIRMADA', 'Confirmados'],
  ['CANCELADA', 'Cancelados'],
];
const DELIVERY = [
  ['', 'Todas'],
  ['PENDIENTE', 'Por preparar'],
  ['PREPARADA', 'Por despachar'],
  ['ENVIADA', 'En camino'],
  ['ENTREGADA', 'Entregados'],
];

// Listado de pedidos con búsqueda por cliente, estado, entrega y fechas.
export default class OrderList extends Component {
  status = STATUS;
  delivery = DELIVERY;

  <template>
    <ModuleHeading
      @title="Pedidos y entregas"
      @description="Encuentra un pedido y continúa desde su detalle."
    />
    <FilterForm @onFilter={{@onFilter}} @onReset={{@onReset}}>
      <UxField
        @label="Buscar pedido o cliente"
        @name="q"
        @type="search"
        @value={{@filters.q}}
        placeholder="Número, nombre o correo"
      />
      <UxSelect
        @name="status"
        @label="Pedido"
        @options={{this.status}}
        @value={{@filters.status}}
        @noEmpty={{true}}
      />
      <UxSelect
        @name="delivery"
        @label="Entrega"
        @options={{this.delivery}}
        @value={{@filters.delivery}}
        @noEmpty={{true}}
      />
      <UxField
        @label="Desde"
        @name="from"
        @type="date"
        @value={{@filters.from}}
      />
      <UxField @label="Hasta" @name="to" @type="date" @value={{@filters.to}} />
    </FilterForm>
    {{#if @result.data.length}}
      <div class="ux-table">
        <table>
          <caption>Pedidos de la tienda</caption>
          <thead><tr><th>Pedido / cliente</th><th>Fecha</th><th>Total</th><th
              >Pago</th><th>Entrega</th><th>Acción</th></tr></thead>
          <tbody>
            {{#each @result.data as |r|}}
              <tr>
                <td><strong>#{{r.id}}</strong><br />{{if
                    r.buyer
                    r.buyer
                    "Cliente"
                  }}<small><UxBadge @value={{r.status}} /></small></td>
                <td>{{formatDate r.created_at}}</td>
                <td>{{money r.total}}</td>
                <td><UxBadge @value={{r.paymentStatus}} /><small>{{if
                      r.paymentMethod.name
                      r.paymentMethod.name
                      "Sin selección"
                    }}</small></td>
                <td><UxBadge
                    @value={{r.deliveryStatus}}
                    @delivery={{true}}
                  /></td>
                <td><button
                    class="ux-link"
                    type="button"
                    {{on "click" (fn @onOpen r.id)}}
                  >Abrir pedido →</button></td>
              </tr>
            {{/each}}
          </tbody>
        </table>
      </div>
    {{else}}
      <UxEmpty
        @title="No encontramos pedidos"
        @text="Prueba otra búsqueda o quita los filtros."
      />
    {{/if}}
    <UxPages @pagination={{@result.pagination}} @onPage={{@onPage}} />
  </template>
}
