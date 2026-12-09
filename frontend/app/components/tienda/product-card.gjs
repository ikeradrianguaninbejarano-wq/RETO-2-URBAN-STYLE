import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import VariantSelector from 'frontend/components/tienda/variant-selector';
import PriceLabel from 'frontend/components/tienda/price-label';
import FavoriteButton from 'frontend/components/tienda/favorite-button';
import { placeholder } from 'frontend/utils/catalog';

// Tarjeta de producto del catálogo con favoritos, vista rápida y compra rápida.
export default class ProductCard extends Component {
  @service cart;
  @service shop;
  @service feedback;
  @tracked variant;
  @tracked busy = false;

  get canAdd() {
    return Boolean(this.variant?.stock) && !this.busy;
  }

  @action choose(variant) {
    this.variant = variant;
  }

  @action add(event) {
    event.preventDefault();
    const { product } = this.args;
    this.busy = true;
    try {
      this.cart.add(product, this.variant, 1);
      this.feedback.show(
        `${product.name}, talla ${this.variant.size}, añadida a la bolsa.`,
      );
      this.shop.itemAdded();
    } catch (error) {
      this.feedback.fail(error);
    } finally {
      this.busy = false;
    }
  }

  @action fallback(event) {
    if (!event.target.src.endsWith('/product-placeholder.svg'))
      event.target.src = placeholder;
  }

  <template>
    <article class="product-card">
      <div class="product-image">
        <LinkTo @route="producto" @model={{@product.id}}><img
            class="product-photo"
            src={{@product.image}}
            alt={{@product.name}}
            width="620"
            height="752"
            loading="lazy"
            {{on "error" this.fallback}}
          /></LinkTo>
        <span class="badge">{{@product.badge}}{{#if @product.discountPercent}}
            · −{{@product.discountPercent}}%{{/if}}</span>
        <FavoriteButton @product={{@product}} />
        <button
          class="quick-view-button"
          type="button"
          aria-label="Vista rápida de {{@product.name}}"
          {{on "click" (fn this.shop.openQuickView @product.id)}}
        >VISTA RÁPIDA <span aria-hidden="true">↗</span></button>
      </div>
      <h2><LinkTo
          @route="producto"
          @model={{@product.id}}
        >{{@product.name}}</LinkTo></h2>
      <p class="product-meta"><span>{{@product.category}}</span><span
        ><PriceLabel @product={{@product}} /></span></p>
      <p class="card-description">{{@product.description}}</p>
      <form class="quick-add" {{on "submit" this.add}}>
        <VariantSelector
          @product={{@product}}
          @prefix="card-{{@product.id}}"
          @onChange={{this.choose}}
        />
        <button
          type="submit"
          class="button dark"
          disabled={{if this.canAdd false true}}
        >AGREGAR</button>
      </form>
    </article>
  </template>
}
