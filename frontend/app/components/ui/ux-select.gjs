import { get } from '@ember/helper';
import eq from 'frontend/helpers/eq';

const asText = (value) => String(value ?? '');

// Lista desplegable del panel. @options = [[valor, texto], ...]
<template>
  <label class="ux-field {{if @wide 'ux-wide'}}">{{@label}}<select
      name={{@name}}
      required={{if @noEmpty false true}}
      ...attributes
    >
      {{#unless @noEmpty}}<option value="">Selecciona una opción</option>{{/unless}}
      {{#each @options as |o|}}
        <option
          value={{asText (get o "0")}}
          selected={{eq (asText (get o "0")) (asText @value)}}
        >{{get o "1"}}</option>
      {{/each}}
    </select></label>
</template>
