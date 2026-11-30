export const dialogsView = () => `
    <dialog id="cart-drawer" class="shop-dialog cart-drawer" aria-labelledby="drawer-title">
      <div class="dialog-heading"><div><p class="eyebrow">TU ESTILO, A UN PASO</p><h2 id="drawer-title">MI BOLSA.</h2></div><button class="dialog-close" data-close-dialog aria-label="Cerrar bolsa">×</button></div>
      <p class="overlay-feedback" role="status" tabindex="-1"></p><div id="drawer-content"></div>
    </dialog>
    <dialog id="quick-view" class="shop-dialog quick-view" aria-labelledby="quick-view-title">
      <div class="dialog-heading"><p class="eyebrow">UN VISTAZO A TU PRÓXIMO LOOK</p><button class="dialog-close" data-close-dialog aria-label="Cerrar vista rápida">×</button></div>
      <p class="overlay-feedback" role="status" tabindex="-1"></p><div id="quick-content"></div>
    </dialog>
    <dialog id="image-zoom" class="shop-dialog image-zoom" aria-label="Imagen ampliada del producto">
      <div class="dialog-heading"><p class="eyebrow">LOS DETALLES CUENTAN.</p><button class="dialog-close" data-close-dialog aria-label="Cerrar imagen ampliada">×</button></div>
      <div class="zoom-content"><img alt="" width="700" height="880"></div>
    </dialog>
    <div id="shop-toast" class="shop-toast" aria-hidden="true" hidden></div>`;
