<template>
  <div class="ux-empty"><span aria-hidden="true">○</span>
    <h3>{{if @title @title "Todavía no hay registros"}}</h3>
    <p>{{if
        @text
        @text
        "Los registros aparecerán aquí cuando se complete una operación."
      }}</p>
  </div>
</template>
