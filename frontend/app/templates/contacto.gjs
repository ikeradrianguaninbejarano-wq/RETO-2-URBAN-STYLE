import { pageTitle } from 'ember-page-title';
import ContactIntro from 'frontend/components/tienda/contact-intro';
import ContactForm from 'frontend/components/tienda/contact-form';
import FaqSection from 'frontend/components/tienda/faq-section';

<template>
  {{pageTitle "Contacto"}}
  <section class="contact-section wrap section">
    <ContactIntro @eyebrow="ESTAMOS AL OTRO LADO" @main={{true}} />
    <div><p class="eyebrow">TU MENSAJE EMPIEZA AQUÍ ↘</p><ContactForm /></div>
  </section>
  <FaqSection />
</template>
