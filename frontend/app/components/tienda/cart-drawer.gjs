import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import modalDialog from 'frontend/modifiers/modal-dialog';
import ShippingProgress from 'frontend/components/tienda/shipping-progress';
import CouponForm from 'frontend/components/tienda/coupon-form';
import QuantityControl from 'frontend/components/tienda/quantity-control';
import money from 'frontend/helpers/money';
import { priceCart } from 'frontend/utils/cart';
import { quotePurchase, emptyTotals, unitPrice } from 'frontend/utils/pricing';

const CALCULATING = 'Calculando importes con la tienda…';

// Bolsa lateral: se abre al añadir una prenda o al pulsar el icono de la bolsa.
export default class CartDrawer extends Component {
  @service shop;
  @service cart;
  @service feedback;
  @tracked amounts = { ...emptyTotals(), error: CALCULATING };
  #version = 0;

  get rows() {
    return priceCart(this.cart.items, this.shop.products || []).map((row) => ({
      ...row,
      lineTotal: row.p ? unitPrice(row.p) * row.quantity : 0,
    }));
  }

  get units() {
    return this.cart.count;
  }

  get valid() {
    return this.rows.every((row) => row.valid);
  }

  // Vuelve a cotizar cada vez que cambia la bolsa o el cupón.
  // (Se difiere una microtarea para no modificar el estado durante el renderizado.)
  quote = modifier((element, [revision]) => {
    Promise.resolve(revision).then(() => this.load());
  });

  async load() {
    const version = ++this.#version;
    const rows = this.rows;
    if (!rows.length) return;
    this.amounts = { ...emptyTotals(), error: CALCULATING };
    let amounts;
    try {
      amounts = await quotePurchase(rows, this.cart.coupon);
    } catch (error) {
      amounts = { ...emptyTotals(), error: error.message };
    }
    if (version === this.#version) this.amounts = amounts;
  }

  @action retry() {
    this.load();
  }

  @action setQuantity(index, quantity) {
    try {
      this.cart.update(index, quantity, this.shop.products);
      this.feedback.show('Cantidad actualizada.');
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  @action remove(index) {
    try {
      this.cart.remove(index);
      this.feedback.show('Prenda eliminada de la bolsa.');
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  <template>
    {{#if this.shop.drawerOpen}}
      <dialog
        id="cart-drawer"
        class="shop-dialog cart-drawer"
        aria-labelledby="drawer-title"
        {{modalDialog this.shop.closeDrawer}}
        {{this.quote this.cart.revision}}
      >
        <div class="dialog-heading">
          <div>
            <p class="eyebrow">TU ESTILO, A UN PASO</p>
            <h2 id="drawer-title">MI BOLSA ({{this.units}}).</h2>
          </div>
          <button
            class="dialog-close"
            type="button"
            data-close-dialog
            aria-label="Cerrar bolsa"
            {{on "click" this.shop.closeDrawer}}
          >×</button>
        </div>
        <p
          class="overlay-feedback"
          role="status"
          tabindex="-1"
        >{{this.feedback.overlay}}</p>
        <div id="drawer-content">
          {{#if this.rows.length}}
            <ShippingProgress @subtotal={{this.amounts.subtotal}} />
            <div class="drawer-items">
              {{#each this.rows as |row index|}}
                <article class="drawer-item">
                  {{#if row.p}}
                    <LinkTo
                      @route="producto"
                      @model={{row.id}}
                      tabindex="-1"
                      aria-hidden="true"
                    ><img
                        src={{row.p.image}}
                        alt=""
                        width="100"
                        height="130"
                      /></LinkTo>
                  {{else}}
                    <span>Sin imagen</span>
                  {{/if}}
                  <div>
                    <h3>{{#if row.p}}<LinkTo
                          @route="producto"
                          @model={{row.id}}
                        >{{row.p.name}}</LinkTo>{{else}}Prenda no disponible{{/if}}</h3>
                    <p class="small muted">{{row.size}} / {{row.color}}</p>
                    <p class="drawer-price">{{money row.lineTotal}}</p>
                    {{#unless row.valid}}
                      <p class="field-error">Revisa la cantidad o elimina esta
                        prenda.</p>
                    {{/unless}}
                    <div class="drawer-row-actions">
                      <QuantityControl
                        @row={{row}}
                        @index={{index}}
                        @drawer={{true}}
                        @onChange={{this.setQuantity}}
                      />
                      <button
                        type="button"
                        class="drawer-remove"
                        aria-label="Eliminar {{if row.p row.p.name 'prenda'}}"
                        {{on "click" (fn this.remove index)}}
                      >Eliminar</button>
                    </div>
                  </div>
                </article>
              {{/each}}
            </div>
            <CouponForm @prefix="drawer" />
            {{#if this.amounts.error}}
              <p role="status">{{this.amounts.error}}</p>
              <button
                type="button"
                class="text-button"
                {{on "click" this.retry}}
              >Reintentar cotización</button>
            {{else}}
              <div class="drawer-summary">
                <p><span>Subtotal{{if
                      this.amounts.discount
                      " con descuentos"
                    }}</span><strong>{{money
                      this.amounts.subtotal
                    }}</strong></p>
                {{#if this.amounts.couponDiscount}}
                  <p class="drawer-discount"><span
                    >{{this.amounts.coupon}}</span><span>−{{money
                        this.amounts.couponDiscount
                      }}</span></p>
                {{/if}}
                <p><span>Envío</span><span>{{#if this.amounts.shipping}}{{money
                        this.amounts.shipping
                      }}{{else}}Gratis{{/if}}</span></p>
                <p class="drawer-total"><span>Total</span><strong
                    data-drawer-total={{this.amounts.total}}
                  >{{money this.amounts.total}}</strong></p>
                {{#if this.valid}}
                  <LinkTo class="button dark" @route="carrito">VER MI BOLSA →</LinkTo>
                {{else}}
                  <p class="field-error">Corrige las prendas sin stock antes de
                    continuar.</p>
                  <LinkTo class="drawer-bag-link" @route="carrito">Revisar mi
                    bolsa →</LinkTo>
                {{/if}}
                <p class="small muted">Revisa tus prendas antes de elegir
                  entrega y pago.</p>
                <p class="small muted">Precios con IVA incluido · Tu pedido se
                  confirma al completar el pago.</p>
              </div>
            {{/if}}
          {{else}}
            <div class="drawer-empty">
              <span aria-hidden="true">↗</span>
              <h3>ESPACIO PARA TU PRÓXIMO LOOK.</h3>
              <p>Elige una prenda y empieza a hacerla tuya.</p>
              <LinkTo class="button dark" @route="catalogo">EXPLORAR LA
                COLECCIÓN</LinkTo>
            </div>
          {{/if}}
        </div>
      </dialog>
    {{/if}}
  </template>
}
