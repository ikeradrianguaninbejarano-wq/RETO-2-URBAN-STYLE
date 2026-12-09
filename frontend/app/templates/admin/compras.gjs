import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import PurchaseList from 'frontend/components/admin/compras/purchase-list';
import PurchaseDetail from 'frontend/components/admin/compras/purchase-detail';
import eq from 'frontend/helpers/eq';

<template>
  {{pageTitle "Compras y recepciones"}}
  <section class="section wrap" id="panel-content">
    {{#if (eq @model.kind "detail")}}
      <PurchaseDetail
        @detail={{@model.detail}}
        @lots={{@model.lots}}
        @onBack={{@controller.back}}
      />
    {{else}}
      <WorkspaceBack />
      <PurchaseList
        @result={{@model.result}}
        @restocks={{@model.restocks}}
        @onPage={{@controller.goTo}}
        @onOpen={{@controller.open}}
      />
    {{/if}}
  </section>
</template>
