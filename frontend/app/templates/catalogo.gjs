import { pageTitle } from 'ember-page-title';
import Crumb from 'frontend/components/ui/crumb';
import CatalogBrowser from 'frontend/components/tienda/catalog-browser';
import eq from 'frontend/helpers/eq';

<template>
  {{pageTitle "Catálogo"}}
  <Crumb @current="Catálogo" />
  <CatalogBrowser
    @products={{@model}}
    @paginated={{true}}
    @values={{@controller.values}}
    @page={{@controller.page}}
    @focusSearch={{eq @controller.buscar "1"}}
    @onChange={{@controller.update}}
    @title="SIN REGLAS."
    @description="Infinitas formas de llevarlas. Siluetas amplias, texturas con peso y actitud propia."
  />
  <section class="mix section"><p class="eyebrow">MENOS RUIDO. MÁS ACTITUD.</p>
    <h2>MEZCLA. REPITE.<br />HAZLO TUYO.</h2>
    <p>Básicos con peso y piezas con carácter. El estilo está en cómo los
      llevas, no en seguir las reglas.</p>
  </section>
</template>
