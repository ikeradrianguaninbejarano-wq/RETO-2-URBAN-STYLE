import { pageTitle } from 'ember-page-title';
import { LinkTo } from '@ember/routing';

<template>
  {{pageTitle "Página no encontrada"}}
  <section class="section wrap">
    <h1>PÁGINA NO ENCONTRADA.</h1>
    <p>La dirección no existe. Vuelve al
      <LinkTo @route="catalogo">catálogo</LinkTo>.</p>
  </section>
</template>
