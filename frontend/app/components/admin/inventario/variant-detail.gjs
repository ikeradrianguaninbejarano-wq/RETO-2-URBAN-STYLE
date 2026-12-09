import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import ModuleHeading from 'frontend/components/admin/module-heading';
import DataTable from 'frontend/components/ui/data-table';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxNote from 'frontend/components/ui/ux-note';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxEmpty from 'frontend/components/ui/ux-empty';
import formatDate from 'frontend/helpers/format-date';
import * as business from 'frontend/utils/business';
import { restock } from 'frontend/utils/experience';
import { printElement } from 'frontend/utils/print';
import { kardexRows, adjustmentState } from 'frontend/utils/inventory';

// Lotes, kardex, ajustes, mínimo de reposición y solicitud de reposición de una variante.
export default class VariantDetail extends Component {
  @service workspace;
  @tracked pageData = null;
  @tracked lot = null;
  @tracked direction = 'SALIDA';
  @tracked quantity = 1;

  get kardex() {
    return this.pageData || this.args.kardex;
  }

  get kardexRows() {
    return kardexRows(this.kardex.data);
  }

  // Un lote sin unidades solo admite entradas.
  get directions() {
    return this.lot?.balance > 0
      ? [
          ['SALIDA', 'Salida'],
          ['ENTRADA', 'Entrada'],
        ]
      : [['ENTRADA', 'Entrada']];
  }

  get adjustment() {
    return adjustmentState(this.lot?.balance, this.direction, this.quantity);
  }

  get maxQuantity() {
    return this.direction === 'SALIDA' ? this.lot?.balance : 10000;
  }

  get v() {
    return this.args.variant;
  }

  get motives() {
    return this.workspace.metadata.motives.map((r) => [
      r.codMotivoAjuste,
      r.nombre,
    ]);
  }

  get suggested() {
    return Math.max(1, this.v.minimum - this.v.stock);
  }

  get kp() {
    return this.kardex.pagination;
  }

  get kPages() {
    return Math.max(1, this.kp.totalPages);
  }

  async loadKardex(page) {
    try {
      this.pageData = await business.inventory({
        view: 'kardex',
        variantId: this.v.id,
        page,
        limit: 25,
      });
    } catch (error) {
      this.workspace.notify(error.message, true);
    }
  }

  // Los enlaces internos no pueden cambiar el # de la URL (lo usa el router).
  @action scrollTo(id, event) {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  @action kardexPage(page) {
    this.loadKardex(page);
  }

  @action adjust(lot) {
    const balance = Math.max(0, Number(lot.cantidad_disponible) || 0);
    this.lot = { id: lot.cod_lote, balance };
    this.direction = balance > 0 ? 'SALIDA' : 'ENTRADA';
    this.quantity = 1;
    Promise.resolve().then(() =>
      document
        .getElementById('ux-adjustment')
        ?.scrollIntoView({ behavior: 'smooth' }),
    );
  }

  @action previewInput(event) {
    const form = event.target.form;
    if (!form) return;
    this.direction = form.elements.direction.value;
    this.quantity = Number(form.elements.quantity.value) || 0;
  }

  @action exportKardex() {
    this.workspace.downloadCsv(this.kardexRows, 'kardex');
  }

  @action printKardex() {
    printElement(document.getElementById('kardex-print'));
  }

  @action async saveMinimum(values) {
    await this.workspace.perform('stock-minimum', values, [], () =>
      business.setMinimum(Number(values.id), Number(values.minimum)),
    );
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  @action async requestRestock(values) {
    await this.workspace.perform('restock', values, [], (operationKey) =>
      restock({
        operationKey,
        variantId: Number(values.variantId),
        quantity: Number(values.quantity),
        note: values.note,
      }),
    );
    await this.workspace.reload(
      'Solicitud de reposición enviada a administración.',
    );
  }

  @action async saveAdjustment(values) {
    if (this.adjustment.error) throw new Error(this.adjustment.error);
    await this.workspace.perform('adjust', values, [], (operationKey) =>
      business.send('/ajustes', {
        operationKey,
        lotId: Number(values.lotId),
        reasonId: Number(values.reasonId),
        quantity: Number(values.quantity),
        direction: values.direction,
        reason: values.reason,
      }),
    );
    this.lot = null;
    this.pageData = null;
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  <template>
    <ModuleHeading
      @title={{this.v.name}}
      @description="{{this.v.sku}} · {{this.v.size}} / {{this.v.color}}"
    >
      <button class="ux-secondary" type="button" {{on "click" @onBack}}>← Volver</button>
    </ModuleHeading>
    <div class="ux-metrics">
      <a
        class="ux-metric"
        href="#stock"
        {{on "click" (fn this.scrollTo "stock")}}
      ><span>Vendibles</span><strong>{{this.v.stock}}</strong><small>Abrir
          pendientes
          <span aria-hidden="true">↗</span></small></a>
      <a
        class="ux-metric"
        href="#stock"
        {{on "click" (fn this.scrollTo "stock")}}
      ><span>Físicas</span><strong>{{this.v.physical}}</strong><small>Abrir
          pendientes
          <span aria-hidden="true">↗</span></small></a>
      <a
        class="ux-metric"
        href="#minimum"
        {{on "click" (fn this.scrollTo "minimum")}}
      ><span>Mínimo</span><strong>{{this.v.minimum}}</strong><small>Abrir
          pendientes
          <span aria-hidden="true">↗</span></small></a>
    </div>
    <div class="ux-detail-grid">
      <div>
        <section class="ux-card" id="stock">
          <h2>Ingresos de mercadería (lotes)</h2>
          <p class="ux-muted">Cada lote corresponde a una recepción de compra.
            Las unidades disponibles son la suma de todos los lotes.</p>
          {{#if @lots.data.length}}
            <div class="ux-table">
              <table>
                <thead><tr><th>Unidades disponibles</th><th>Lote</th><th
                    >Entrada</th><th>Condición</th><th>Acción</th></tr></thead>
                <tbody>
                  {{#each @lots.data as |l|}}
                    <tr>
                      <td><strong>{{l.cantidad_disponible}}</strong></td>
                      <td>{{l.codigo}}</td>
                      <td>{{formatDate l.fecha_entrada}}</td>
                      <td><UxBadge @value={{l.condicion}} /></td>
                      <td><button
                          type="button"
                          class="ux-link"
                          {{on "click" (fn this.adjust l)}}
                        >{{if
                            (hasUnits l)
                            "Ajustar"
                            "Registrar entrada"
                          }}</button></td>
                    </tr>
                  {{/each}}
                </tbody>
              </table>
            </div>
          {{else}}
            <UxEmpty
              @title="Sin lotes"
              @text="Recibe una compra para incorporar existencias."
            />
          {{/if}}
          <p class="ux-muted">Hasta
            {{@lots.pagination.limit}}
            lotes recientes de esta variante.</p>
        </section>
        <section class="ux-card">
          <h2>Kardex de la variante</h2>
          <div class="ux-actions">
            <button
              type="button"
              class="ux-secondary"
              {{on "click" this.exportKardex}}
            >Descargar página CSV</button>
            <button
              type="button"
              class="ux-secondary"
              {{on "click" this.printKardex}}
            >Imprimir página</button>
          </div>
          <div id="kardex-print">
            <DataTable
              @rows={{this.kardexRows}}
              @caption="Últimos movimientos"
            />
          </div>
          <p class="ux-muted">{{this.kp.total}}
            movimientos en total. Página
            {{this.kp.page}}
            de
            {{this.kPages}}.</p>
          <div class="ux-actions">
            <button
              type="button"
              disabled={{if (lte this.kp.page 1) true false}}
              {{on "click" (fn this.kardexPage (dec this.kp.page))}}
            >Anterior</button>
            <button
              type="button"
              disabled={{if (gte this.kp.page this.kp.totalPages) true false}}
              {{on "click" (fn this.kardexPage (inc this.kp.page))}}
            >Siguiente</button>
          </div>
        </section>
        <div id="ux-adjustment">
          {{#if this.lot}}
            <UxForm
              @op="adjust"
              @title="Ajuste del lote #{{this.lot.id}}"
              @button="Registrar ajuste"
              @disabled={{if this.adjustment.error true false}}
              @onSubmit={{this.saveAdjustment}}
              {{on "input" this.previewInput}}
            >
              <input type="hidden" name="lotId" value={{this.lot.id}} />
              <p class="ux-wide">Saldo actual:
                <strong>{{this.lot.balance}}</strong>. El movimiento quedará en
                el historial.</p>
              <UxSelect
                @name="direction"
                @label="Movimiento"
                @options={{this.directions}}
                @value={{this.direction}}
                @noEmpty={{true}}
              />
              <UxField
                @label="Cantidad"
                @name="quantity"
                @type="number"
                @value="1"
                min="1"
                max={{this.maxQuantity}}
                step="1"
                required
                aria-invalid={{if this.adjustment.error "true" "false"}}
              />
              <UxSelect
                @name="reasonId"
                @label="Motivo"
                @options={{this.motives}}
              />
              <UxNote @label="Detalle u observación" />
              <p class="ux-wide">Saldo resultante:
                <strong>{{this.adjustment.result}}</strong></p>
              {{#if this.adjustment.error}}
                <p
                  class="ux-wide field-error"
                  role="alert"
                >{{this.adjustment.error}}</p>
              {{/if}}
            </UxForm>
          {{/if}}
        </div>
      </div>
      <aside>
        <UxForm
          @op="stock-minimum"
          @title="Mínimo de reposición"
          @button="Guardar mínimo"
          @onSubmit={{this.saveMinimum}}
          id="minimum"
        >
          <input type="hidden" name="id" value={{this.v.id}} />
          <UxField
            @label="Unidades mínimas"
            @name="minimum"
            @type="number"
            @value={{this.v.minimum}}
            min="0"
            max="100000"
            required
          />
        </UxForm>
        <UxForm
          @op="restock"
          @title="Solicitar reposición"
          @button="Enviar a administración"
          @onSubmit={{this.requestRestock}}
        >
          <input type="hidden" name="variantId" value={{this.v.id}} />
          <UxField
            @label="Unidades sugeridas"
            @name="quantity"
            @type="number"
            @value={{this.suggested}}
            min="1"
            max="10000"
            required
          />
          <UxField @label="Observación" @name="note" maxlength="200" />
        </UxForm>
        <div class="ux-notice">La solicitud no crea una compra ni aumenta
          existencias. Administración revisa el abastecimiento.</div>
      </aside>
    </div>
  </template>
}

function hasUnits(lot) {
  return Number(lot.cantidad_disponible) > 0;
}
function lte(a, b) {
  return a <= b;
}
function gte(a, b) {
  return a >= b;
}
function inc(n) {
  return n + 1;
}
function dec(n) {
  return n - 1;
}
