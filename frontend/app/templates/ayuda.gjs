import { pageTitle } from 'ember-page-title';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import Crumb from 'frontend/components/ui/crumb';
import FaqSection from 'frontend/components/tienda/faq-section';
import eq from 'frontend/helpers/eq';

const reveal = modifier((element, [open]) => {
  if (open) element.scrollIntoView({ block: 'start' });
});

<template>
  {{pageTitle "Ayuda"}}
  <Crumb @current="Ayuda" />
  <section class="section wrap narrow"><p class="eyebrow">AYUDA / SIN RODEOS</p>
    <h1>COMPRA CON CLARIDAD.</h1>
    <details open><summary>¿Cómo hago un pedido?</summary><p>Abre el
        <LinkTo @route="catalogo">catálogo</LinkTo>, elige una prenda y talla y
        añade a la bolsa. Revisa las cantidades y el total, completa tus datos
        de entrega y elige cómo pagar (tarjeta de demostración o transferencia
        con la referencia del comprobante). Al finalizar, el pago se confirma y
        tu pedido queda confirmado. Guarda el código privado que aparece al
        terminar.</p></details>
    <details
      id="envios"
      open={{eq @controller.seccion "envios"}}
      {{reveal (eq @controller.seccion "envios")}}
    ><summary>Envíos y devoluciones</summary><p>La tienda es solo online con
        entrega a domicilio. Envío gratis en compras desde 100 USD (después de
        descuentos). Si tu compra es menor, el envío cuesta 5 USD. Tu pedido se
        confirma al completar el pago: en ese momento se registra el cobro
        (simulado, sin dinero real) y se descuentan las prendas del stock. La
        política de 30 días forma parte del diseño; el prototipo permite guardar
        una consulta, sin procesar devoluciones.</p></details>
    <details
      id="tallas"
      open={{eq @controller.seccion "tallas"}}
      {{reveal (eq @controller.seccion "tallas")}}
    ><summary>Guía de tallas</summary><p>Consulta las tallas, colores y
        disponibilidad en la ficha de cada prenda. Contacta con la tienda para
        confirmar medidas.</p></details>
    <details><summary>¿Cómo corrijo mi selección?</summary><p>Puedes cambiar
        cantidades, eliminar prendas y regresar al catálogo. Si vuelves del
        formulario a la bolsa, tus datos de entrega se conservan durante la
        sesión y debes volver a confirmar la selección.</p></details>
    <details><summary>¿Cómo consulto un pedido?</summary><p>Abre
        <LinkTo @route="cliente.pedido">Tu pedido</LinkTo>
        e introduce el código privado. La confirmación también se conserva
        durante la sesión. No compartas el código.</p></details>
    <details
      id="privacidad"
      open={{eq @controller.seccion "privacidad"}}
      {{reveal (eq @controller.seccion "privacidad")}}
    ><summary>Privacidad y condiciones del prototipo</summary><p>La bolsa se
        guarda en este navegador. Los favoritos requieren iniciar sesión y se
        guardan en este navegador para tu cuenta. El borrador de entrega y los
        códigos de consulta y reintento se conservan durante la sesión. Los
        pedidos y mensajes enviados quedan registrados en el sistema de la
        tienda. No compartas el código privado de tu pedido. La vista del
        catálogo se recuerda mediante una cookie funcional durante 30 días. El
        pago es una simulación académica: no uses tarjetas reales; no se cobra
        dinero.</p></details>
    <details><summary>Navegación accesible</summary><p>Usa Tab para recorrer
        controles, Enter para activar enlaces y Escape para cerrar el menú
        móvil. El enlace inicial salta al contenido. Se respeta movimiento
        reducido y los mensajes de estado se anuncian.</p></details>
  </section>
  <FaqSection />
</template>
