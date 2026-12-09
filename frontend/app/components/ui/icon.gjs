import asset from 'frontend/helpers/asset';

const src = (name) => asset(`assets/img/${name}.svg`);

<template><img class="icon {{@class}}" src={{src @name}} alt="" /></template>
