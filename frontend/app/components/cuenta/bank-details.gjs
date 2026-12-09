import { transferAccount } from 'frontend/utils/store-payment';

const bank = () => transferAccount;

// Datos de la cuenta de la tienda para la transferencia de demostración.
<template>
  {{#let (bank) as |b|}}
    <section class="bank-details">
      <h3>Datos para tu transferencia</h3>
      <dl>
        <div><dt>Banco</dt><dd>{{b.bank}}</dd></div>
        <div><dt>Titular</dt><dd>{{b.holder}}</dd></div>
        <div><dt>Tipo de cuenta</dt><dd>{{b.type}}</dd></div>
        <div><dt>Número de cuenta</dt><dd><strong
            >{{b.account}}</strong></dd></div>
      </dl>
      <p>Usa el importe del pedido y registra la referencia del comprobante para
        completar la transferencia de demostración.</p>
    </section>
  {{/let}}
</template>
