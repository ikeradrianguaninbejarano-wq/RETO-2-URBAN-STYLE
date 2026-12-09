import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ProductList from 'frontend/components/admin/productos/product-list';
import ProductDetail from 'frontend/components/admin/productos/product-detail';
import eq from 'frontend/helpers/eq';

<template>
  {{pageTitle "Productos"}}
  <section class="section wrap" id="panel-content">
    {{#if (eq @model.kind "detail")}}
      <ProductDetail
        @product={{@model.product}}
        @publicProduct={{@model.publicProduct}}
        @onBack={{@controller.back}}
      />
    {{else}}
      <WorkspaceBack />
      <ProductList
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
