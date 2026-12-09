import { get, fn } from '@ember/helper';
import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import UxField from 'frontend/components/ui/ux-field';
import DataTable from 'frontend/components/ui/data-table';
import eq from 'frontend/helpers/eq';
import { decimal } from 'frontend/utils/labels';
import {
  salesSections,
  invoiceRows,
  movementRows,
  promotionRows,
  belowMinimumRows,
  day,
  defaultRange,
  rangeError,
} from 'frontend/utils/reports';

const TABS = [
  ['ventas', 'Ventas'],
  ['facturas', 'Facturas'],
  ['movimientos', 'Movimientos de inventario'],
  ['descuentos', 'Descuentos y promociones'],
  ['inventario', 'Inventario'],
];

export default class AdminReportes extends Component {
  @service workspace;
  @service router;
  @tracked tab = 'ventas';
  @tracked rangeMessage = '';
  tabs = TABS;

  get d() {
    return this.args.model.data;
  }

  get rangeText() {
    return `Del ${day(this.d.range.from)} al ${day(this.d.range.to)}`;
  }

  get sales() {
    return salesSections(this.d.sales);
  }

  get invoices() {
    return invoiceRows(this.d.invoices);
  }

  get movements() {
    return movementRows(this.d.movements);
  }

  get movementTotals() {
    const rows = this.d.movements;
    const sum = (sign) =>
      rows
        .filter((r) => Math.sign(Number(r.signo)) === sign)
        .reduce((total, r) => total + Number(r.cantidad), 0);
    return [
      ['Movimientos', rows.length],
      ['Unidades que entraron', sum(1)],
      ['Unidades que salieron', sum(-1)],
    ];
  }

  get discountMetrics() {
    return [
      ['Monto descontado', decimal(this.d.discounts.total)],
      ['Pedidos con descuento', this.d.discounts.orders],
      ['Promociones usadas', this.d.discounts.promotions.length],
    ];
  }

  get promotions() {
    return promotionRows(this.d.discounts.promotions);
  }

  get inventoryMetrics() {
    const i = this.d.inventory;
    return [
      ['Variantes activas', i.variantes],
      ['Unidades disponibles', i.unidades],
      ['Variantes bajo el mínimo', i.reposicion],
      ['Costo de salidas (FIFO) en el periodo', decimal(i.fifoCost)],
    ];
  }

  get below() {
    return belowMinimumRows(this.d.inventory.below);
  }

  // "Buscar": valida el rango y lo guarda en la URL (?from=&to=); la ruta vuelve a pedir
  // los datos (refreshModel) y todas las pestañas usan el mismo resultado.
  @action search(event) {
    event.preventDefault();
    const form = event.target;
    const from = form.elements.from.value;
    const to = form.elements.to.value;
    this.rangeMessage = rangeError(from, to);
    if (this.rangeMessage) return;
    const current = this.router.currentRoute?.queryParams ?? {};
    if ((current.from ?? '') === from && (current.to ?? '') === to)
      this.router.refresh('admin.reportes');
    else this.router.transitionTo({ queryParams: { from, to, page: 1 } });
  }

  // "Limpiar": vuelve a los últimos 30 días.
  @action clear(event) {
    const form = event.target.form;
    const range = defaultRange();
    form.elements.from.value = range.from;
    form.elements.to.value = range.to;
    this.rangeMessage = '';
    const current = this.router.currentRoute?.queryParams ?? {};
    if (current.from || current.to)
      this.router.transitionTo({ queryParams: { from: '', to: '', page: 1 } });
    else this.router.refresh('admin.reportes');
  }

  @action select(tab, event) {
    event.preventDefault();
    this.tab = tab;
  }

  @action download(rows, name) {
    this.workspace.downloadCsv(rows, `reporte-${name}`);
  }

  <template>
    {{pageTitle "Reportes"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Reportes"
        @description="Ventas, facturas, inventario y descuentos de la tienda en el rango de fechas elegido."
      />
      <form
        class="ux-filters"
        data-ux-filter
        aria-label="Rango de fechas del reporte"
        {{on "submit" this.search}}
      >
        <UxField
          @label="Desde"
          @name="from"
          @type="date"
          @value={{this.d.range.from}}
          aria-describedby="report-range-error"
        />
        <UxField
          @label="Hasta"
          @name="to"
          @type="date"
          @value={{this.d.range.to}}
          aria-describedby="report-range-error"
        />
        <button class="button" type="submit">Buscar</button>
        <button
          class="ux-secondary"
          type="button"
          {{on "click" this.clear}}
        >Limpiar</button>
      </form>
      {{#if this.rangeMessage}}
        <p
          id="report-range-error"
          class="field-error"
          role="alert"
        >{{this.rangeMessage}}</p>
      {{/if}}
      <p class="ux-muted">{{this.rangeText}}. Solo cuentan los pedidos con pago
        confirmado. Sin fechas se muestran los últimos 30 días.</p>
      <nav class="ux-tabbar" aria-label="Secciones del reporte">
        {{#each this.tabs as |t|}}
          <a
            href="#{{get t '0'}}"
            aria-current={{if (eq this.tab (get t "0")) "page"}}
            {{on "click" (fn this.select (get t "0"))}}
          >{{get t "1"}}</a>
        {{/each}}
      </nav>

      {{#if (eq this.tab "ventas")}}
        <div class="ux-metrics">
          {{#each this.sales.metrics as |m|}}
            <article class="ux-metric"><span>{{get m "0"}}</span><strong>{{get
                  m
                  "1"
                }}</strong></article>
          {{/each}}
        </div>
        <div class="ux-actions">
          <button
            type="button"
            class="ux-secondary"
            {{on "click" (fn this.download this.sales.byDay "ventas-por-dia")}}
          >Descargar ventas por día (CSV)</button>
          <button
            type="button"
            class="ux-secondary"
            {{on
              "click"
              (fn this.download this.sales.top "productos-vendidos")
            }}
          >Descargar productos más vendidos (CSV)</button>
        </div>
        <DataTable @rows={{this.sales.byDay}} @caption="Ventas por día" />
        <DataTable @rows={{this.sales.byMonth}} @caption="Ventas por mes" />
        <DataTable
          @rows={{this.sales.top}}
          @caption="Productos más vendidos (antes de devoluciones)"
        />
      {{else if (eq this.tab "facturas")}}
        <div class="ux-actions">
          <button
            type="button"
            class="ux-secondary"
            {{on "click" (fn this.download this.invoices "facturas")}}
          >Descargar facturas (CSV)</button>
        </div>
        <DataTable @rows={{this.invoices}} @caption="Facturas emitidas" />
      {{else if (eq this.tab "movimientos")}}
        <div class="ux-metrics">
          {{#each this.movementTotals as |m|}}
            <article class="ux-metric"><span>{{get m "0"}}</span><strong>{{get
                  m
                  "1"
                }}</strong></article>
          {{/each}}
        </div>
        <div class="ux-actions">
          <button
            type="button"
            class="ux-secondary"
            {{on "click" (fn this.download this.movements "movimientos")}}
          >Descargar movimientos (CSV)</button>
        </div>
        <DataTable
          @rows={{this.movements}}
          @caption="Entradas y salidas de inventario (máximo 1000)"
        />
      {{else if (eq this.tab "descuentos")}}
        <div class="ux-metrics">
          {{#each this.discountMetrics as |m|}}
            <article class="ux-metric"><span>{{get m "0"}}</span><strong>{{get
                  m
                  "1"
                }}</strong></article>
          {{/each}}
        </div>
        <div class="ux-actions">
          <button
            type="button"
            class="ux-secondary"
            {{on "click" (fn this.download this.promotions "promociones")}}
          >Descargar promociones (CSV)</button>
        </div>
        <DataTable @rows={{this.promotions}} @caption="Promociones usadas" />
      {{else}}
        <div class="ux-metrics">
          {{#each this.inventoryMetrics as |m|}}
            <article class="ux-metric"><span>{{get m "0"}}</span><strong>{{get
                  m
                  "1"
                }}</strong></article>
          {{/each}}
        </div>
        <div class="ux-actions">
          <button
            type="button"
            class="ux-secondary"
            {{on "click" (fn this.download this.below "bajo-minimo")}}
          >Descargar variantes bajo el mínimo (CSV)</button>
        </div>
        <DataTable @rows={{this.below}} @caption="Variantes bajo el mínimo" />
        <p class="ux-muted">Las unidades y el mínimo son actuales; el costo FIFO
          corresponde a las salidas por venta del periodo y no representa
          utilidad neta.</p>
      {{/if}}
    </section>
  </template>
}
