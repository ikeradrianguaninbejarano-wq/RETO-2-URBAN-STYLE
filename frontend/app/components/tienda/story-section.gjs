import asset from 'frontend/helpers/asset';

// Historia de la marca (Inicio y Nosotros).
<template>
  <section class="story" aria-labelledby="story-title">
    <div class="story-picture"><img
        src={{asset "assets/img/2b195.png"}}
        alt="Comunidad urbana caminando por la ciudad"
        loading="lazy"
      /><span>NO ES UNA TENDENCIA. ES TU FORMA DE ESTAR.</span></div>
    <div class="story-copy"><p class="eyebrow">01 / NOSOTROS</p>
      <h2 id="story-title">NO VENDEMOS<br />UNA FORMA<br />DE SER.</h2>
      <p>Te damos espacio para encontrar la tuya. URBAN STYLE nace de la
        expresión personal y de todo lo que pasa a pie de calle: música,
        movimiento y encuentros que no estaban en el plan.</p>
      <p>Creamos prendas duraderas, cortes amplios y detalles que importan.
        Piezas que se mezclan con lo que ya eres y siguen contigo más allá de
        una temporada.</p>
      <div class="meta"><span>EXPRESIÓN PROPIA</span><span>HECHO PARA DURAR</span></div>
    </div>
  </section>
</template>
