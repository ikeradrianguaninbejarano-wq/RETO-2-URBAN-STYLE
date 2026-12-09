import stateLabel from 'frontend/helpers/state-label';
import badgeTone from 'frontend/helpers/badge-tone';

// Estado con color: positivo, negativo o neutro.
<template>
  <span class="ux-badge {{badgeTone @value}}">{{stateLabel @value}}</span>
</template>
