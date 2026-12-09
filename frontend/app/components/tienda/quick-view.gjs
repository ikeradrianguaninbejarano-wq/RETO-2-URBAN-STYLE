import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import modalDialog from 'frontend/modifiers/modal-dialog';
import ProductGallery from 'frontend/components/tienda/product-gallery';
import VariantSelector from 'frontend/components/tienda/variant-selector';
import PriceLabel from 'frontend/components/tienda/price-label';

// Vista rápida de una prenda en un diálogo, con compra directa.
export default class QuickView extends Component {
  @service shop;
  @service cart;
  @service feedback;
  @tracked variant;

  get product() {
    return this.shop.quickProduct;
  }

  @action choose(variant) {
    this.variant = variant;
  }

  @action add(event) {
    event.preventDefault();
    try {
      this.cart.add(this.product, this.variant, 1);
      this.feedback.show(
        `${this.product.name}, talla ${this.variant.size}, añadida a la bolsa.`,
      );
      this.shop.itemAdded();
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  <template>
    {{#if this.product}}
      <dialog
        id="quick-view"
        class="shop-dialog quick-view"
        aria-labelledby="quick-view-title"
        {{modalDialog this.shop.closeQuickView}}
      >
        <div class="dialog-heading">
          <p class="eyebrow">UN VISTAZO A TU PRÓXIMO LOOK</p>
          <button
            class="dialog-close"
            type="button"
            data-close-dialog
            aria-label="Cerrar vista rápida"
            {{on "click" this.shop.closeQuickView}}
          >×</button>
        </div>
        <p
          class="overlay-feedback"
          role="status"
          tabindex="-1"
        >{{this.feedback.overlay}}</p>
        <div id="quick-content">
          <div class="quick-view-layout">
            <div><ProductGallery
                @product={{this.product}}
                @prefix="quick"
              /></div>
            <div class="quick-info">
              <p class="eyebrow">{{this.product.category}}
                /
                {{this.product.badge}}</p>
              <h2 id="quick-view-title">{{this.product.name}}</h2>
              <p class="quick-price"><PriceLabel
                  @product={{this.product}}
                /></p>
              <p class="description">{{this.product.description}}</p>
              <form class="quick-purchase" {{on "submit" this.add}}>
                <VariantSelector
                  @product={{this.product}}
                  @prefix="quick-{{this.product.id}}"
                  @onChange={{this.choose}}
                />
                <button
                  type="submit"
                  class="button dark"
                  disabled={{if this.variant.stock false true}}
                >AGREGAR A MI BOLSA <span aria-hidden="true">↗</span></button>
              </form>
              <LinkTo
                class="quick-detail-link"
                @route="producto"
                @model={{this.product.id}}
              >Ver todos los detalles →</LinkTo>
              <p class="small muted">Disponibilidad consultada en la tienda. El
                carrito no reserva existencias.</p>
            </div>
          </div>
        </div>
      </dialog>
    {{/if}}
  </template>
}
