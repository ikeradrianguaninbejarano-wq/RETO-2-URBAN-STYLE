import { pageTitle } from 'ember-page-title';
import Crumb from 'frontend/components/ui/crumb';
import StorySection from 'frontend/components/tienda/story-section';
import ServicesStrip from 'frontend/components/tienda/services-strip';

<template>
  {{pageTitle "Nosotros"}}
  <Crumb @current="Nosotros" />
  <section class="section wrap"><p class="eyebrow">URBAN STYLE / NUESTRA
      HISTORIA</p>
    <h1>HECHO PARA LA CALLE.</h1>
    <p>Una marca ficticia. Un proyecto sobre expresión personal y una
      experiencia de compra clara.</p>
  </section>
  <StorySection />
  <ServicesStrip />
</template>
