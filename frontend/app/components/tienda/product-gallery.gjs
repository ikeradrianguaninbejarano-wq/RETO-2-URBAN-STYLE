import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import eq from 'frontend/helpers/eq';

const LABELS = ['vista frontal', 'vista posterior', 'detalle del tejido'];

// Galería con miniaturas y ampliación de la imagen principal.
export default class ProductGallery extends Component {
  @service shop;
  @tracked selected = 0;

  get images() {
    const { product } = this.args;
    return [product.image, ...product.gallery].map((src, index) => ({
      src,
      index,
      label: LABELS[Math.min(index, 2)],
    }));
  }

  get main() {
    return this.images[this.selected] ?? this.images[0];
  }

  get prefix() {
    return this.args.prefix || 'detail';
  }

  @action select(index) {
    this.selected = index;
  }

  @action zoom() {
    this.shop.openZoom(
      this.main.src,
      `${this.args.product.name}, ${this.main.label}`,
    );
  }

  <template>
    <div class="interactive-gallery" data-gallery>
      <button
        class="gallery-zoom-trigger"
        type="button"
        aria-label="Ampliar imagen de {{@product.name}}"
        {{on "click" this.zoom}}
      >
        <img
          id="{{this.prefix}}-main-image"
          class="gallery-main"
          src={{this.main.src}}
          alt="{{@product.name}}, {{this.main.label}}"
          width="700"
          height="880"
        />
        <span>AMPLIAR <span aria-hidden="true">↗</span></span>
      </button>
      <div
        class="gallery-thumbs"
        role="group"
        aria-label="Fotografías de {{@product.name}}"
      >
        {{#each this.images as |image|}}
          <button
            type="button"
            aria-label="Ver {{image.label}}"
            aria-pressed={{if (eq image.index this.selected) "true" "false"}}
            aria-controls="{{this.prefix}}-main-image"
            {{on "click" (fn this.select image.index)}}
          ><img
              src={{image.src}}
              alt=""
              width="90"
              height="110"
              loading="lazy"
            /></button>
        {{/each}}
      </div>
      <p class="gallery-note">{{#if (gt this.images.length 1)}}ELIGE UNA VISTA ·
          AMPLÍA PARA VER LOS DETALLES{{else}}AMPLÍA PARA VER LOS DETALLES{{/if}}</p>
    </div>
  </template>
}

const gt = (a, b) => a > b;
