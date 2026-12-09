import { pageTitle } from 'ember-page-title';
import { LinkTo } from '@ember/routing';
import asset from 'frontend/helpers/asset';
import Icon from 'frontend/components/ui/icon';
import CatalogBrowser from 'frontend/components/tienda/catalog-browser';
import StorySection from 'frontend/components/tienda/story-section';
import ServicesStrip from 'frontend/components/tienda/services-strip';
import ContactIntro from 'frontend/components/tienda/contact-intro';
import ContactForm from 'frontend/components/tienda/contact-form';

<template>
  {{pageTitle "Inicio"}}
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <div class="meta"><span>DROP 04 / SIN REGLAS</span><span>2026</span></div>
      <h1 id="hero-title">LA CALLE ES TUYA.</h1>
      <p>Sin permiso. Sin etiquetas. Prendas con carácter para moverte a tu
        manera. Conoce el nuevo uniforme de la calle.</p>
      <LinkTo class="button" @route="catalogo">EXPLORAR EL DROP
        <Icon @name="81003" /></LinkTo>
      <div class="meta hero-note"><span>VOLUMEN / TEXTURA / ACTITUD</span><span
        >↘</span></div>
    </div>
    <div class="hero-photo"><img
        src={{asset "assets/img/8859f.png"}}
        alt="Campaña Sin reglas, moda urbana en la ciudad"
        fetchpriority="high"
      /><span>EL ESTILO NO PIDE PERMISO. ↗</span></div>
  </section>
  <div class="ticker">TU ESTILO. TUS REGLAS.<span>
      / TU ESTILO. TUS REGLAS.</span></div>
  <CatalogBrowser
    @products={{@model}}
    @title="EL NUEVO UNIFORME."
    @description="Prendas para tu día a día. Siluetas amplias, texturas con peso y actitud propia."
  />
  <StorySection />
  <ServicesStrip />
  <section class="contact-section wrap section">
    <ContactIntro @eyebrow="02 / CONTACTO" />
    <div><p class="eyebrow">TU MENSAJE EMPIEZA AQUÍ ↘</p><ContactForm /></div>
  </section>
</template>
