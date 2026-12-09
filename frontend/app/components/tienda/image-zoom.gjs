import Component from '@glimmer/component';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import modalDialog from 'frontend/modifiers/modal-dialog';

export default class ImageZoom extends Component {
  @service shop;

  <template>
    {{#if this.shop.zoom}}
      <dialog
        id="image-zoom"
        class="shop-dialog image-zoom"
        aria-label="Imagen ampliada del producto"
        {{modalDialog this.shop.closeZoom}}
      >
        <div class="dialog-heading">
          <p class="eyebrow">LOS DETALLES CUENTAN.</p>
          <button
            class="dialog-close"
            type="button"
            data-close-dialog
            aria-label="Cerrar imagen ampliada"
            {{on "click" this.shop.closeZoom}}
          >×</button>
        </div>
        <div class="zoom-content"><img
            src={{this.shop.zoom.src}}
            alt={{this.shop.zoom.alt}}
            width="700"
            height="880"
          /></div>
      </dialog>
    {{/if}}
  </template>
}
