import { pageTitle } from 'ember-page-title';
import { LinkTo } from '@ember/routing';
import Crumb from 'frontend/components/ui/crumb';
import Icon from 'frontend/components/ui/icon';
import CustomerOrder from 'frontend/components/cuenta/customer-order';

<template>
  {{pageTitle "Tu pedido"}}
  <Crumb @current="Tu pedido" />
  <section class="section wrap narrow">
    <p class="eyebrow">03 / TU PEDIDO</p>
    <h1>HECHO A TU MANERA.</h1>
    {{#if @model.user}}
      <CustomerOrder />
    {{/if}}
    <LinkTo class="button" @route="catalogo">SEGUIR EXPLORANDO EL DROP
      <Icon @name="81003" /></LinkTo>
  </section>
</template>
