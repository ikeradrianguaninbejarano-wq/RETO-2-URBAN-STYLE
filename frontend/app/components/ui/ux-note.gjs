// Motivo obligatorio de una operación del panel.
<template>
  <label class="ux-field ux-wide">{{if @label @label "Motivo"}}<textarea
      name={{if @name @name "reason"}}
      minlength="5"
      maxlength="300"
      required
    ></textarea></label>
</template>
