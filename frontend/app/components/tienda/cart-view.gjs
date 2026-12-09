import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn, hash } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import ShippingProgress from 'frontend/components/tienda/shipping-progress';
import CouponForm from 'frontend/components/tienda/coupon-form';
import OrderSummary from 'frontend/components/tienda/order-summary';
import QuantityControl from 'frontend/components/tienda/quantity-control';
import VariantSelector from 'frontend/components/tienda/variant-selector';
import PriceLabel from 'frontend/components/tienda/price-label';
import money from 'frontend/helpers/money';
import { priceCart, addItem } from 'frontend/utils/cart';
import { quotePurchase, emptyTotals } from 'frontend/utils/pricing';
import { readCart } from 'frontend/utils/storage';

const CALCULATING = 'Calculando importes con la tienda…';

// Página "Tu bolsa": cantidades, cambio de talla/color, cupón, resumen y deshacer.
export default class CartView extends Component {
  @service cart;
  @service feedback;
  @tracked amounts = { ...emptyTotals(), error: CALCULATING };
  @tracked busy = true;
  @tracked removed = null;
  #afterRemoval = '';
  #version = 0;

  get rows() {
    return priceCart(this.cart.items, this.args.products).map((row) => ({
      ...row,
      key: `${row.id}|${row.size}|${row.color}`,
    }));
  }

  get units() {
    return this.cart.count;
  }

  get updatedText() {
    return this.cart.updatedAt
      ? `Última actualización: ${new Date(this.cart.updatedAt).toLocaleString('es-EC')}`
      : 'El carrito aún no tiene cambios guardados.';
  }

  get valid() {
    return this.rows.every((row) => row.valid);
  }

  quote = modifier((element, [revision]) => {
    Promise.resolve(revision).then(() => this.load());
  });

  async load() {
    const version = ++this.#version;
    const rows = this.rows;
    if (!rows.length) {
      this.busy = false;
      return;
    }
    this.busy = true;
    this.amounts = { ...emptyTotals(), error: CALCULATING };
    let amounts;
    try {
      amounts = await quotePurchase(rows, this.cart.coupon);
    } catch (error) {
      amounts = { ...emptyTotals(), error: error.message };
    }
    if (version !== this.#version) return;
    this.amounts = amounts;
    this.busy = false;
  }

  @action retry() {
    this.load();
  }

  @action setQuantity(index, quantity) {
    try {
      this.cart.update(index, quantity, this.args.products);
      this.feedback.show('Cantidad actualizada.');
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  @action changeVariant(index, variant) {
    if (!variant) return;
    try {
      const items = readCart();
      const row = items[index];
      const product = this.args.products.find((p) => p.id === row.id);
      this.cart.save(
        addItem(
          items.filter((_, i) => i !== index),
          product,
          variant,
          row.quantity,
        ),
      );
      this.feedback.show('Talla y color actualizados.');
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  @action remove(index) {
    try {
      const rows = readCart();
      this.cart.remove(index);
      this.removed = rows;
      this.#afterRemoval = JSON.stringify(readCart());
      this.feedback.show('Prenda eliminada de la bolsa.');
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  @action undo() {
    try {
      if (!this.removed || JSON.stringify(readCart()) !== this.#afterRemoval)
        throw new Error(
          'La bolsa cambió. Añade la prenda de nuevo desde el catálogo.',
        );
      this.cart.save(this.removed);
      this.removed = null;
      this.feedback.show('Prenda recuperada.');
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  @action clear() {
    try {
      this.cart.clear();
      this.feedback.show('Bolsa vaciada.');
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  <template>
    <h1 id="bag-title">TU BOLSA ({{this.units}}).</h1>
    <p class="muted">Muchas formas de hacerlas tuyas.</p>
    <p id="cart-updated" class="small muted">{{this.updatedText}}</p>
    {{#if this.removed}}
      <div class="ux-undo" id="cart-undo" role="status"><span>Prenda eliminada
          de la bolsa.</span><button
          type="button"
          {{on "click" this.undo}}
        >Deshacer</button></div>
    {{/if}}
    <div
      id="cart"
      aria-busy={{if this.busy "true" "false"}}
      {{this.quote this.cart.revision}}
    >
      {{#if this.rows.length}}
        <div class="bag-layout">
          <div>
            {{#unless this.amounts.error}}
              <ShippingProgress @subtotal={{this.amounts.subtotal}} />
            {{/unless}}
            {{#each this.rows key="key" as |row index|}}
              <article class="cart-row">
                {{#if row.p}}
                  <img
                    src={{row.p.image}}
                    alt={{row.p.name}}
                    width="140"
                    height="178"
                  />
                {{else}}
                  <span>Sin imagen</span>
                {{/if}}
                <div>
                  <h2>{{#if row.p}}<LinkTo
                        @route="producto"
                        @model={{row.id}}
                      >{{row.p.name}}</LinkTo>{{else}}Prenda no disponible{{/if}}</h2>
                  <p>Color: {{row.color}} · Talla: {{row.size}}</p>
                  <p class="line-price">{{#if row.p}}<PriceLabel
                        @product={{row.p}}
                      />{{else}}{{money 0}}{{/if}}</p>
                  {{#unless row.valid}}
                    <p>Stock insuficiente. Reduce la cantidad o elimina esta
                      prenda.</p>
                  {{/unless}}
                  {{#if row.p}}
                    <div data-edit-variant-row={{index}}>
                      <VariantSelector
                        @product={{row.p}}
                        @prefix="bag-{{index}}"
                        @initial={{row.v}}
                        @onChange={{fn this.changeVariant index}}
                      />
                    </div>
                  {{/if}}
                  <div class="row-actions">
                    <QuantityControl
                      @row={{row}}
                      @index={{index}}
                      @onChange={{this.setQuantity}}
                    />
                    <button
                      type="button"
                      class="remove"
                      aria-label="Eliminar {{if row.p row.p.name 'prenda'}}"
                      {{on "click" (fn this.remove index)}}
                    >Eliminar</button>
                  </div>
                </div>
              </article>
            {{/each}}
            <button
              class="text-button"
              type="button"
              {{on "click" this.clear}}
            >Vaciar bolsa</button><br />
            <LinkTo class="text-button" @route="catalogo">← SEGUIR EXPLORANDO EL
              DROP</LinkTo>
          </div>
          <aside>
            <CouponForm />
            <div class="order-summary">
              <h2>BUENA ELECCIÓN.</h2>
              {{#if this.amounts.error}}
                <p role="status">{{this.amounts.error}}</p>
                <button
                  type="button"
                  class="text-button"
                  {{on "click" this.retry}}
                >Reintentar cotización</button>
              {{else if this.valid}}
                <OrderSummary
                  @rows={{this.rows}}
                  @amounts={{this.amounts}}
                  @withCheckout={{true}}
                />
              {{else}}
                <p>Corrige las prendas sin stock de tu bolsa para continuar.</p>
                <LinkTo class="button" @route="catalogo">VOLVER AL CATÁLOGO</LinkTo>
              {{/if}}
            </div>
            <div class="bag-policies">
              <p>30 DÍAS PARA CAMBIAR DE IDEA.</p>
              <p>Consulta condiciones de entrega.
                <LinkTo @route="ayuda" @query={{hash seccion="envios"}}>Ver
                  condiciones de envío y devolución.</LinkTo></p>
            </div>
          </aside>
        </div>
      {{else}}
        <div class="empty-state">
          <h2>TU BOLSA ESTÁ VACÍA.</h2>
          <p>Encuentra una prenda que vaya contigo.</p>
          <LinkTo class="button" @route="catalogo">EXPLORAR EL DROP</LinkTo>
        </div>
      {{/if}}
    </div>
  </template>
}
