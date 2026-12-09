import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { hash } from '@ember/helper';
import Icon from 'frontend/components/ui/icon';
import ProductGallery from 'frontend/components/tienda/product-gallery';
import VariantSelector from 'frontend/components/tienda/variant-selector';
import PriceLabel from 'frontend/components/tienda/price-label';
import ProductCard from 'frontend/components/tienda/product-card';
import money from 'frontend/helpers/money';
import upper from 'frontend/helpers/upper';
import { unitPrice } from 'frontend/utils/pricing';

const FEATURES = [
  'Una pieza de la colección Sin reglas.',
  'Revisa talla, color y disponibilidad antes de añadir.',
  'Precio y disponibilidad actualizados desde la tienda.',
];

// Ficha completa: galería, talla/color, cantidad, detalles y recomendaciones.
export default class ProductDetail extends Component {
  @service cart;
  @service shop;
  @service feedback;
  @tracked variant;
  @tracked quantity = 1;

  get product() {
    return this.args.product;
  }

  get features() {
    return FEATURES;
  }

  get price() {
    return unitPrice(this.product);
  }

  get saving() {
    return this.product.price - this.price;
  }

  get maxQuantity() {
    return Math.min(this.variant?.stock || 0, 20);
  }

  get unavailable() {
    return !this.variant || this.variant.stock <= 0;
  }

  @action choose(variant) {
    this.variant = variant;
    this.quantity = 1;
  }

  @action setQuantity(event) {
    this.quantity = Number(event.target.value);
  }

  @action add(event) {
    event.preventDefault();
    try {
      this.cart.add(this.product, this.variant, this.quantity);
      this.feedback.show(
        'Prenda añadida a tu bolsa. Puedes seguir explorando o abrirla para revisar.',
      );
      this.shop.itemAdded();
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  <template>
    <section class="detail-section section wrap">
      <div class="detail">
        <div class="gallery"><ProductGallery @product={{this.product}} /></div>
        <div class="product-info">
          <p class="eyebrow">DROP 04 / SIN REGLAS · {{this.product.badge}}</p>
          <h1>{{upper this.product.name}}</h1>
          <div>
            <p class="detail-price"><PriceLabel @product={{this.product}} /></p>
            {{#if this.product.discountPercent}}
              <p class="discount-label">{{this.product.discountPercent}}% DE
                DESCUENTO · AHORRAS
                {{money this.saving}}</p>
            {{/if}}
            <p class="small muted">Precio en USD · IVA incluido (15 %)</p>
          </div>
          <p class="description">{{this.product.description}}</p>
          <form id="add" class="purchase-form" {{on "submit" this.add}}>
            <VariantSelector
              @product={{this.product}}
              @prefix="detail-{{this.product.id}}"
              @onChange={{this.choose}}
            />
            <LinkTo
              class="size-guide-link"
              @route="ayuda"
              @query={{hash seccion="tallas"}}
            >Guía de tallas ↗</LinkTo>
            <div class="quantity-field"><label
                for="quantity"
              >Cantidad</label><input
                id="quantity"
                type="number"
                value={{this.quantity}}
                min="1"
                max={{this.maxQuantity}}
                required
                disabled={{this.unavailable}}
                {{on "change" this.setQuantity}}
              /></div>
            <button
              type="submit"
              class="button"
              disabled={{this.unavailable}}
            >AÑADIR A LA BOLSA ·
              {{money this.price}}</button>
          </form>
          <div class="purchase-perks">
            <p><Icon @name="e783a" /> Envío gratis a partir de 100 USD.</p>
            <p><Icon @name="d7a8f" /> Devoluciones en 30 días.</p>
            <LinkTo @route="carrito">Ver mi bolsa →</LinkTo>
          </div>
        </div>
      </div>
    </section>
    <section class="product-specs">
      <div class="wrap spec-layout">
        <div class="construction">
          <h2>EL PESO ESTÁ EN LOS DETALLES.</h2>
          <div><h3>DISEÑADA PARA QUEDARSE</h3>
            <ul>{{#each this.features as |feature|}}<li
                >{{feature}}</li>{{/each}}</ul></div>
          <div><h3>CUÍDALA. LLÉVALA MÁS.</h3><p>Sigue las indicaciones de la
              etiqueta de la prenda. Consulta con la tienda si necesitas más
              información.</p></div>
        </div>
        <div class="size-guide" id="size-guide">
          <h3>GUÍA DE TALLAS / REFERENCIA</h3>
          <p>Las tallas y el stock disponibles se muestran en el selector. Para
            dudas sobre el ajuste,
            <LinkTo @route="contacto">guarda una consulta</LinkTo>
            antes de confirmar.</p>
        </div>
      </div>
    </section>
    <section class="section wrap recommendations">
      <p class="eyebrow">SIGUE CONSTRUYENDO TU ESTILO</p>
      <h2>COMPLETA EL UNIFORME.</h2>
      <div class="products" id="recommended">
        {{#each @recommended key="id" as |product|}}
          <ProductCard @product={{product}} />
        {{/each}}
      </div>
    </section>
  </template>
}
