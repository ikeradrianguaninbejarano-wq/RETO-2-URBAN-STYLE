import { pageTitle } from 'ember-page-title';
import { LinkTo } from '@ember/routing';
import Crumb from 'frontend/components/ui/crumb';
import ProductDetail from 'frontend/components/tienda/product-detail';
import list from 'frontend/helpers/list';

<template>
  {{#if @model.product}}
    {{pageTitle @model.product.name}}
  {{else}}
    {{pageTitle "Detalle de producto"}}
  {{/if}}
  <Crumb
    @parent="Catálogo"
    @parentRoute="catalogo"
    @current="Detalle de producto"
  />
  <div id="product" aria-busy="false">
    {{#if @model.product}}
      {{#each (list @model.product) key="id" as |product|}}
        <ProductDetail
          @product={{product}}
          @recommended={{@model.recommended}}
        />
      {{/each}}
    {{else}}
      <section class="section wrap">
        <h1>PRENDA NO ENCONTRADA.</h1>
        <p>Elige una prenda desde el
          <LinkTo @route="catalogo">catálogo</LinkTo>.</p>
      </section>
    {{/if}}
  </div>
</template>
