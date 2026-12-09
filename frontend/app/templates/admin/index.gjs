import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { hash } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { pageTitle } from 'ember-page-title';
import ModuleHeading from 'frontend/components/admin/module-heading';
import MetricLink from 'frontend/components/admin/metric-link';

// Mi espacio del personal (admin/index).
export default class AdminIndex extends Component {
  @service router;
  @service workspace;

  get m() {
    return this.args.model;
  }

  get firstName() {
    return this.m.user.name.split(' ')[0];
  }

  get description() {
    return `Este es tu espacio de ${this.m.workspace.role.toLowerCase()}. Selecciona un pendiente para comenzar.`;
  }

  get requests() {
    const d = this.m.data;
    return `${d.requests}${d.requestsTruncated ? '+' : ''}`;
  }

  get requestsText() {
    return this.m.data.requestsTruncated
      ? 'Pendientes entre las últimas 100 consultas'
      : 'Consultas de tu área';
  }

  get isAdmin() {
    return this.m.user.roles.includes('admin');
  }

  get tasks() {
    return this.m.workspace.tasks.filter((t) => t.id !== 'tablas');
  }

  @action refresh() {
    this.workspace.refreshCurrent();
  }

  <template>
    {{pageTitle "Gestión"}}
    {{#if @model}}
      <section class="section wrap" id="panel-content">
        <ModuleHeading
          @title="Hola, {{this.firstName}}"
          @description={{this.description}}
        >
          <button
            type="button"
            class="ux-secondary"
            {{on "click" this.refresh}}
          >Actualizar</button>
        </ModuleHeading>
        <div class="ux-metrics">
          {{#if this.m.data.orders}}
            <MetricLink
              @label="Por verificar"
              @value={{this.m.data.orders.waiting}}
              @route="admin.pedidos"
              @query={{hash status="PENDIENTE"}}
            />
            <MetricLink
              @label="Por preparar"
              @value={{this.m.data.orders.preparation}}
              @route="admin.pedidos"
              @query={{hash status="CONFIRMADA" delivery="PENDIENTE"}}
            />
            <MetricLink
              @label="Por despachar"
              @value={{this.m.data.orders.prepared}}
              @route="admin.pedidos"
              @query={{hash delivery="PREPARADA"}}
            />
            <MetricLink
              @label="En camino"
              @value={{this.m.data.orders.shipped}}
              @route="admin.pedidos"
              @query={{hash delivery="ENVIADA"}}
            />
          {{/if}}
          {{#if this.m.data.inventory}}
            <MetricLink
              @label="Reponer existencias"
              @value={{this.m.data.inventory.low}}
              @route="admin.inventario"
              @query={{hash alert="low"}}
            />
            <MetricLink
              @label="Variantes agotadas"
              @value={{this.m.data.inventory.out}}
              @route="admin.inventario"
              @query={{hash alert="out"}}
            />
            <MetricLink
              @label="Compras por recibir"
              @value={{this.m.data.inventory.incoming}}
              @route="admin.compras"
            />
            <MetricLink
              @label="Unidades vendibles"
              @value={{this.m.data.inventory.units}}
              @route="admin.inventario"
            />
          {{/if}}
          <MetricLink
            @label="Consultas por atender"
            @value={{this.requests}}
            @route="admin.solicitudes"
            @description={{this.requestsText}}
          />
          {{#if this.isAdmin}}
            {{#if this.m.data.orders}}
              <MetricLink
                @label="Devoluciones con saldo"
                @value={{this.m.data.orders.refunds}}
                @route="admin.posventa"
                @description="Revisar antes de registrar dinero devuelto"
              />
            {{/if}}
          {{/if}}
        </div>
        <section class="ux-section">
          <h2>Tus herramientas</h2>
          <div class="ux-task-grid">
            {{#each this.tasks as |t|}}
              <LinkTo class="ux-task" @route={{t.route}}>
                <h3>{{t.title}}</h3>
                <p>{{t.description}}</p>
                <span>Abrir sección ↗</span>
              </LinkTo>
            {{/each}}
          </div>
        </section>
        <div class="ux-notice">Los pedidos pendientes no reservan existencias.
          Los pagos demo y los comprobantes académicos se identifican en cada
          operación.</div>
      </section>
    {{/if}}
  </template>
}
