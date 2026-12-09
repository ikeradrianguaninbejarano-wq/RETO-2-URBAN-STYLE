import stateLabel from 'frontend/helpers/state-label';
import badgeTone from 'frontend/helpers/badge-tone';

// Con @delivery={{true}} el valor es una etapa de entrega: PENDIENTE se lee
// "Por preparar" (no es un pago pendiente).
const label = (value, delivery) =>
  delivery && value === 'PENDIENTE' ? 'Por preparar' : stateLabel(value);

// Estado con color: positivo, negativo o neutro.
<template>
  <span class="ux-badge {{badgeTone @value}}">{{label @value @delivery}}</span>
</template>
