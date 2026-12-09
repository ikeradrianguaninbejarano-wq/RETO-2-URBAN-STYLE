import { LinkTo } from '@ember/routing';

<template>
  <div class="services">
    <div><p>01 / ENVÍO GRATIS +100 USD</p><p>Tu próximo uniforme, sin gastos
        extra.</p></div>
    <div><p>02 / 30 DÍAS PARA DECIDIR</p><p>Condiciones de devolución de
        demostración.</p></div>
    <div><p>03 / ESTAMOS AL OTRO LADO</p><LinkTo @route="contacto">Escríbenos
        desde el formulario →</LinkTo></div>
  </div>
</template>
