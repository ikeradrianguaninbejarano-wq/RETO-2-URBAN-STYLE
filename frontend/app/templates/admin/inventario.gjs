import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import VariantList from 'frontend/components/admin/inventario/variant-list';
import VariantDetail from 'frontend/components/admin/inventario/variant-detail';
import eq from 'frontend/helpers/eq';

<template>
  {{pageTitle "Inventario y kardex"}}
  <section class="section wrap" id="panel-content">
    {{#if (eq @model.kind "detail")}}
      <VariantDetail
        @variant={{@model.variant}}
        @lots={{@model.lots}}
        @kardex={{@model.kardex}}
        @onBack={{@controller.back}}
      />
    {{else}}
      <WorkspaceBack />
      <VariantList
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
