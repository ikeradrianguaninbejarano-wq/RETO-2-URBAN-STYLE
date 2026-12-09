// Presentación del contacto (Inicio y Contacto).
<template>
  <div class="contact-intro"><p class="eyebrow">{{@eyebrow}}</p>
    {{#if @main}}
      <h1>¿QUÉ SE<br />CUENTA?</h1>
    {{else}}
      <h2>¿QUÉ SE<br />CUENTA?</h2>
    {{/if}}
    <p class="lead">Una duda sobre tu talla, tu pedido o una idea que no puede
      esperar. Escríbenos. Aquí hablamos de tú a tú.</p>
    <div class="contact-data"><p class="contact-email">hola@urbanstyle.es</p><p
      >Lunes a viernes · 10:00–18:00<br />Identidad de contacto del prototipo.</p></div>
    <p class="muted small">¿Es sobre un pedido? Incluye el código en tu mensaje
      para identificarlo. Usa datos ficticios: es un proyecto académico.</p>
  </div>
</template>
