import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import OrderList from 'frontend/components/admin/pedidos/order-list';
import OrderDetail from 'frontend/components/admin/pedidos/order-detail';
import eq from 'frontend/helpers/eq';

<template>
  {{pageTitle "Pedidos y entregas"}}
  <section class="section wrap" id="panel-content">
    {{#if (eq @model.kind "detail")}}
      <OrderDetail @detail={{@model.detail}} @onBack={{@controller.back}} />
    {{else}}
      <WorkspaceBack />
      <OrderList
        @result={{@model.result}}
        @filters={{@controller.filters}}
        @onFilter={{@controller.filter}}
        @onReset={{@controller.reset}}
        @onPage={{@controller.goTo}}
        @onOpen={{@controller.open}}
      />
    {{/if}}
  </section>
</template>
