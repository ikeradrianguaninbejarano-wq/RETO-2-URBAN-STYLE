import { pageTitle } from 'ember-page-title';
import Crumb from 'frontend/components/ui/crumb';
import CheckoutPage from 'frontend/components/tienda/checkout-page';

<template>
  {{pageTitle "Finalizar compra"}}
  <Crumb @current="Finalizar compra" />
  <section class="section wrap purchase-checkout" id="checkout-root">
    {{#if @model}}
      <CheckoutPage
        @user={{@model.user}}
        @products={{@model.products}}
        @methods={{@model.methods}}
      />
    {{/if}}
  </section>
</template>
