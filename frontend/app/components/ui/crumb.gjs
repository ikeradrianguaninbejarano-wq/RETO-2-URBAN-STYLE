import { LinkTo } from '@ember/routing';

// Ruta de navegación (Inicio / … / página actual).
<template>
  <nav class="crumb wrap" aria-label="Ruta de navegación"><LinkTo
      @route="index"
    >Inicio</LinkTo>
    {{#if @parent}}/ <LinkTo @route={{@parentRoute}}>{{@parent}}</LinkTo>{{/if}}
    /
    <span>{{@current}}</span></nav>
</template>
