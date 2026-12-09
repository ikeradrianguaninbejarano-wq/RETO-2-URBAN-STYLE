import Component from '@glimmer/component';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import ModuleHeading from 'frontend/components/admin/module-heading';
import PurchaseForm from 'frontend/components/admin/compras/purchase-form';
import DataTable from 'frontend/components/ui/data-table';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxEmpty from 'frontend/components/ui/ux-empty';
import UxPages from 'frontend/components/ui/ux-pages';
import money from 'frontend/helpers/money';
import formatDate from 'frontend/helpers/format-date';
import { date } from 'frontend/utils/format';

// Compras a proveedores y solicitudes de reposición recibidas.
export default class PurchaseList extends Component {
  @service session;
  @service workspace;

  get isAdmin() {
    return this.session.user.roles.includes('admin');
  }

  get restockRows() {
    const variants = this.workspace.metadata.variants;
    return this.args.restocks.data.map((x) => ({
      fecha: date(x.date),
      variante:
        variants.find((v) => v.codVariante === x.variantId)?.sku || x.variantId,
      unidades: x.quantity,
      observacion: x.note,
    }));
  }

  <template>
    <ModuleHeading
      @title="Compras y recepciones"
      @description="La compra registra lo solicitado. La recepción incorpora las unidades."
    />
    {{#if this.isAdmin}}
      <details class="ux-card"><summary>Crear compra a proveedor</summary><PurchaseForm
        /></details>
    {{/if}}
    {{#if @restocks.data.length}}
      <details class="ux-card"><summary>Solicitudes de reposición · últimas
          {{@restocks.data.length}}</summary>
        <p class="ux-muted">Historial de necesidades enviadas a administración.
          Revisa las compras existentes antes de crear otra.</p>
        <DataTable
          @rows={{this.restockRows}}
          @caption="Reposiciones solicitadas"
        />
      </details>
    {{/if}}
    {{#if @result.data.length}}
      <div class="ux-table">
        <table>
          <caption>Compras a proveedores</caption>
          <thead><tr><th>Compra / proveedor</th><th>Estado</th><th
              >Recibido</th><th>Total</th><th>Acción</th></tr></thead>
          <tbody>
            {{#each @result.data as |x|}}
              <tr>
                <td><strong>#{{x.id}} · {{x.supplier}}</strong><small
                  >{{formatDate x.date}}</small></td>
                <td><UxBadge @value={{x.status}} /></td>
                <td>{{x.received}} / {{x.requested}} unidades</td>
                <td>{{money x.total}}</td>
                <td><button
                    class="ux-link"
                    type="button"
                    {{on "click" (fn @onOpen x.id)}}
                  >Abrir compra →</button></td>
              </tr>
            {{/each}}
          </tbody>
        </table>
      </div>
    {{else}}
      <UxEmpty
        @title="No hay compras"
        @text="Administración puede crear la primera compra a proveedor."
      />
    {{/if}}
    <UxPages @pagination={{@result.pagination}} @onPage={{@onPage}} />
  </template>
}
