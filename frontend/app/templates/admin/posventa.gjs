import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import ReturnCard from 'frontend/components/admin/posventa/return-card';
import UxEmpty from 'frontend/components/ui/ux-empty';
import UxPages from 'frontend/components/ui/ux-pages';

export default class AdminPosventa extends Component {
  @service router;

  @action openOrder(id) {
    this.router.transitionTo('admin.pedidos', { queryParams: { id } });
  }

  <template>
    {{pageTitle "Devoluciones"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Devoluciones y reembolsos"
        @description="Consulta las prendas recibidas y el dinero reconocido. Abre un pedido para registrar una devolución."
      />
      {{#each @model.result.data as |item|}}
        <ReturnCard @item={{item}} @onOpenOrder={{this.openOrder}} />
      {{else}}
        <UxEmpty @title="Sin devoluciones registradas" />
      {{/each}}
      <UxPages
        @pagination={{@model.result.pagination}}
        @onPage={{@controller.goTo}}
      />
    </section>
  </template>
}
