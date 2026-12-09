import { pageTitle } from 'ember-page-title';

<template>
  {{pageTitle "Error"}}
  <section class="section wrap" role="alert">
    <h1>NO SE PUDO CARGAR.</h1>
    <p>{{if
        @model.message
        @model.message
        "No se pudo cargar el contenido."
      }}</p>
    <p>Recarga la página para volver a intentarlo.</p>
  </section>
</template>
