import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { validateCoupon, quotePurchase } from 'frontend/utils/pricing';

// Cupón de descuento: la tienda lo valida con una cotización antes de guardarlo.
export default class CouponForm extends Component {
  @service cart;
  @service feedback;
  @tracked error = '';
  @tracked busy = false;
  @tracked value = this.cart.coupon;

  get prefix() {
    return this.args.prefix || 'bag';
  }

  @action input(event) {
    this.value = event.target.value;
  }

  @action async apply(event) {
    event.preventDefault();
    this.busy = true;
    try {
      const code = validateCoupon(this.value);
      if (!this.cart.items.length)
        throw new Error('Agrega una prenda antes de aplicar el cupón.');
      await quotePurchase(this.cart.items, code);
      this.cart.setCoupon(code);
      this.error = '';
      this.feedback.show(
        'Cupón validado por la tienda. Los importes se actualizarán.',
      );
    } catch (error) {
      this.error = error.message;
    } finally {
      this.busy = false;
    }
  }

  @action remove() {
    try {
      this.cart.setCoupon('');
      this.value = '';
      this.feedback.show(
        'Cupón eliminado. El total y el envío se han actualizado.',
      );
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  <template>
    <div class="coupon-box">
      <form novalidate {{on "submit" this.apply}}>
        <label for="{{this.prefix}}-coupon">¿TIENES UN CUPÓN?</label>
        <p class="small">Introduce un código vigente de la tienda.</p>
        <div class="coupon-controls">
          <input
            id="{{this.prefix}}-coupon"
            name="coupon"
            value={{this.value}}
            placeholder="Escribe tu código"
            maxlength="30"
            autocapitalize="characters"
            spellcheck="false"
            aria-describedby="{{this.prefix}}-coupon-error"
            aria-invalid={{if this.error "true" "false"}}
            {{on "input" this.input}}
          />
          <button
            class="button secondary"
            type="submit"
            disabled={{this.busy}}
          >Aplicar</button>
        </div>
        <p
          class="field-error"
          id="{{this.prefix}}-coupon-error"
          role="status"
          hidden={{if this.error false true}}
        >{{this.error}}</p>
      </form>
      {{#if this.cart.coupon}}
        <p class="coupon-applied">{{this.cart.coupon}}
          aplicado
          <button type="button" {{on "click" this.remove}}>Quitar cupón</button></p>
      {{/if}}
    </div>
  </template>
}
