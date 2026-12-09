// Mensaje de error accesible bajo un campo de formulario.
<template>
  <p
    id={{@id}}
    class="field-error"
    aria-live="polite"
    aria-atomic="true"
    hidden={{if @message false true}}
  >{{@message}}</p>
</template>
