import money from 'frontend/helpers/money';
import { unitPrice } from 'frontend/utils/pricing';

<template>
  {{#if @product.discountPercent}}
    <span class="sale-price"><del aria-label="Precio anterior">{{money
          @product.price
          @product.currency
        }}</del>
      <strong>{{money (unitPrice @product) @product.currency}}</strong></span>
  {{else}}
    {{money @product.price @product.currency}}
  {{/if}}
</template>
