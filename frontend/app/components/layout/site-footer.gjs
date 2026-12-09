import { LinkTo } from '@ember/routing';
import { hash } from '@ember/helper';

<template>
  <footer>
    <div class="footer-top">
      <div class="manifesto">
        <h2>NO SIGAS EL RITMO. MÁRCALO.</h2>
        <p>Ropa para expresarte. Calle para inspirarte.</p>
        <LinkTo @route="nosotros">CONOCE NUESTRA HISTORIA ↗</LinkTo>
      </div>
      <nav aria-label="Ayuda">
        <p>AYUDA</p>
        <LinkTo @route="ayuda" @query={{hash seccion="envios"}}>Envíos y
          devoluciones</LinkTo>
        <LinkTo @route="ayuda" @query={{hash seccion="tallas"}}>Guía de tallas</LinkTo>
        <LinkTo @route="contacto">Contacto</LinkTo>
      </nav>
      <nav aria-label="Información">
        <p>INFORMACIÓN</p>
        <LinkTo
          @route="ayuda"
          @query={{hash seccion="privacidad"}}
        >Privacidad</LinkTo>
        <LinkTo @route="ayuda" @query={{hash seccion="privacidad"}}>Condiciones
          de compra</LinkTo>
        <LinkTo @route="cliente.pedido">Consulta tu pedido</LinkTo>
      </nav>
    </div>
    <p class="footer-signature">URBAN STYLE</p>
    <div class="footer-credits"><span>© 2026 URBAN STYLE</span><span>HECHO PARA
        LA CALLE.</span></div>
    <p class="prototype-note">URBAN STYLE · Precios en USD con IVA incluido ·
      Pedidos pendientes de pago.</p>
  </footer>
</template>
