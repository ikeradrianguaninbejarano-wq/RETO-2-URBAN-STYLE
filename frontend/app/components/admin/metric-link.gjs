import { LinkTo } from '@ember/routing';

// Indicador del inicio del panel que abre el módulo con su filtro.
<template>
  <LinkTo
    class="ux-metric"
    @route={{@route}}
    @query={{if @query @query (emptyQuery)}}
  >
    <span>{{@label}}</span>
    <strong>{{@value}}</strong>
    <small>{{if @description @description "Abrir pendientes"}}
      <span aria-hidden="true">↗</span></small>
  </LinkTo>
</template>

function emptyQuery() {
  return {};
}
