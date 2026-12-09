import { pageTitle } from 'ember-page-title';
import Crumb from 'frontend/components/ui/crumb';
import CartView from 'frontend/components/tienda/cart-view';

<template>
  {{pageTitle "Tu bolsa"}}
  <Crumb @current="Tu bolsa" />
  <section class="section wrap">
    <CartView @products={{@model}} />
  </section>
</template>
