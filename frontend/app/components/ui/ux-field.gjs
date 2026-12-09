// Campo del panel: etiqueta con input (o el contenido que se pase como bloque).
<template>
  <label class="ux-field {{if @wide 'ux-wide'}}">{{@label}}
    {{#if (has-block)}}
      {{yield}}
    {{else}}
      <input
        name={{@name}}
        type={{if @type @type "text"}}
        value={{@value}}
        ...attributes
      />
    {{/if}}
  </label>
</template>
