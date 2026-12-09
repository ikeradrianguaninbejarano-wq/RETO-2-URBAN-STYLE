import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import focusOn from 'frontend/modifiers/focus-on';
import fieldRule from 'frontend/modifiers/field-rule';
import FieldError from 'frontend/components/ui/field-error';
import CardWallet from 'frontend/components/cuenta/card-wallet';
import TransferFields from 'frontend/components/cuenta/transfer-fields';
import OrderSummary from 'frontend/components/tienda/order-summary';
import PurchaseComplete from 'frontend/components/tienda/purchase-complete';
import eq from 'frontend/helpers/eq';
import { paymentDetails } from 'frontend/utils/cards';
import { discardCheckout } from 'frontend/utils/checkout-continuation';
import { saveOrder, pendingOrderCode } from 'frontend/utils/orders';
import { paymentLabel } from 'frontend/utils/checkout';
import {
  readCart,
  readSession,
  writeSession,
  removeSession,
} from 'frontend/utils/storage';
import { priceCart } from 'frontend/utils/cart';
import { quotePurchase } from 'frontend/utils/pricing';
import { payDemo } from 'frontend/utils/demo-payment';
import { accountKey, session } from 'frontend/utils/session';
import { issueInvoice } from 'frontend/utils/business';
import { validateField } from 'frontend/utils/validation';

const FIELDS = ['name', 'email', 'address', 'phone', 'identification'];
const STEPS = ['Entrega', 'Pago', 'Revisión'];

// Compra en tres pasos: entrega, pago (tarjeta o transferencia) y revisión.
export default class CheckoutPage extends Component {
  @service cart;
  @service feedback;
  @tracked step = 0;
  @tracked methodId = null;
  @tracked amounts = null;
  @tracked summaryText = 'Consultando importes…';
  @tracked quoted = '';
  @tracked busy = false;
  @tracked order = null;
  @tracked errors = {};
  @tracked draft = {};
  form = null;
  #revision = 0;
  paymentError = false;

  constructor() {
    super(...arguments);
    const { user } = this.args;
    const saved = readSession(this.draftKey, {});
    this.draft = {
      name: saved.name || [user.name, user.lastName].filter(Boolean).join(' '),
      email: user.email,
      phone: saved.phone || user.phone || '',
      identification: saved.identification || user.identification || '',
      address: saved.address || '',
    };
    this.methodId = this.args.methods.some(
      (m) => m.codMetodoPago === saved.paymentMethodId,
    )
      ? saved.paymentMethodId
      : null;
  }

  get draftKey() {
    return accountKey('urban-checkout-draft', this.args.user.id);
  }

  get steps() {
    return STEPS.map((name, index) => ({
      index,
      label: `0${index + 2} ${name}`,
      current: index === this.step ? 'step' : undefined,
      disabled: index > this.step,
    }));
  }

  get method() {
    return this.args.methods.find((m) => m.codMetodoPago === this.methodId);
  }

  get methods() {
    return this.args.methods.map((m) => ({
      ...m,
      label: paymentLabel(m),
      hint:
        m.nombre === 'TRANSFERENCIA'
          ? 'Completa los datos del comprobante para confirmar el pago.'
          : 'Confirma el pago al finalizar tu compra.',
    }));
  }

  get methodLabel() {
    return paymentLabel(this.method);
  }

  get rows() {
    return priceCart(this.cart.items, this.args.products);
  }

  get invalidCart() {
    return !this.rows.length || this.rows.some((row) => !row.valid);
  }

  get signature() {
    return JSON.stringify({
      items: this.cart.items,
      coupon: this.cart.coupon,
      email: this.draft.email,
      deliveryMode: 'ENVIO',
    });
  }

  get canSubmit() {
    return Boolean(this.quoted) && this.quoted === this.signature && !this.busy;
  }

  customer() {
    const f = this.form.elements;
    return {
      name: f.name.value.trim(),
      email: f.email.value.trim().toLowerCase(),
      phone: f.phone.value.trim(),
      deliveryMode: 'ENVIO',
      identification: f.identification.value.trim(),
      address: f.address.value.trim(),
      paymentMethodId: this.method?.codMetodoPago,
      consent: f.consent.checked,
    };
  }

  setup = modifier((form) => {
    this.form = form;
  });

  // Vuelve a cotizar cuando cambian la bolsa o el cupón.
  quote = modifier((element, [revision]) => {
    Promise.resolve(revision).then(() => this.render());
  });

  async render() {
    if (this.order || this.busy) return;
    const current = ++this.#revision;
    const snapshot = this.signature;
    this.quoted = '';
    if (this.invalidCart) {
      this.amounts = null;
      return;
    }
    this.summaryText = 'Actualizando tu compra…';
    this.amounts = null;
    try {
      const amounts = await quotePurchase(this.cart.items, this.cart.coupon, {
        deliveryMode: 'ENVIO',
        ...(this.draft.email ? { email: this.draft.email } : {}),
      });
      if (current !== this.#revision || snapshot !== this.signature) return;
      this.amounts = amounts;
      this.quoted = snapshot;
    } catch (error) {
      if (current === this.#revision) {
        this.summaryText = error.message;
        this.feedback.fail(error);
      }
    }
  }

  check(field) {
    const message = field.checkValidity()
      ? validateField(field.name, field.value)
      : field.validationMessage;
    this.errors = { ...this.errors, [field.name]: message || '' };
    return !message;
  }

  @action validate(event) {
    this.check(event.target);
  }

  @action saveDraft() {
    const f = this.form.elements;
    this.draft = Object.fromEntries(
      FIELDS.map((name) => [name, f[name].value]),
    );
    writeSession(this.draftKey, {
      ...this.draft,
      paymentMethodId: this.method?.codMetodoPago,
    });
  }

  @action chooseMethod(id) {
    this.methodId = id;
    this.saveDraft();
  }

  @action paymentInput() {
    if (!this.paymentError) return;
    try {
      paymentDetails(this.form, this.method?.nombre);
      this.paymentError = false;
      this.feedback.show('Datos de pago completos. Puedes revisar tu pedido.');
    } catch {
      /* Se espera a que todos los datos de pago estén completos. */
    }
  }

  validStep() {
    if (this.step === 0) {
      const fields = [
        'name',
        'email',
        'phone',
        'address',
        'identification',
      ].map((name) => this.form.elements[name]);
      const invalid = fields.filter((field) => !this.check(field));
      invalid[0]?.focus();
      return !invalid.length;
    }
    if (this.step === 1 && !this.method) {
      this.feedback.show('Selecciona un método de pago para continuar.', true);
      return false;
    }
    if (this.step === 1) {
      try {
        paymentDetails(this.form, this.method?.nombre);
        this.paymentError = false;
      } catch (error) {
        this.paymentError = true;
        this.feedback.show(error.message, true);
        return false;
      }
    }
    return true;
  }

  @action next() {
    if (this.validStep()) this.step = Math.min(2, this.step + 1);
  }

  @action back() {
    this.step = Math.max(0, this.step - 1);
  }

  @action goTo(index) {
    if (index <= this.step) this.step = index;
  }

  @action async submit(event) {
    event.preventDefault();
    if (this.busy || this.order) return;
    if (this.step !== 2) {
      this.next();
      return;
    }
    if (session()?.user.id !== this.args.user.id) {
      this.feedback.fail(
        new Error('La cuenta cambió. Recarga antes de confirmar el pedido.'),
      );
      return;
    }
    if (!this.method) {
      this.step = 1;
      return;
    }
    if (!this.form.elements.consent.checked) {
      this.form.elements.consent.reportValidity();
      return;
    }
    if (!this.canSubmit) {
      await this.render();
      this.feedback.show(
        'Revisa los importes actualizados antes de confirmar.',
      );
      return;
    }
    let details;
    try {
      details = paymentDetails(this.form, this.method.nombre);
    } catch (error) {
      this.step = 1;
      this.feedback.fail(error);
      return;
    }
    this.busy = true;
    const items = readCart();
    const data = this.customer();
    const methodName = this.method.nombre;
    const instrument =
      methodName === 'TRANSFERENCIA' ? 'demo_transfer' : 'demo_approved';
    try {
      let result = await saveOrder(items, this.cart.coupon, data);
      let paymentError = '';
      if (['TARJETA', 'TRANSFERENCIA'].includes(methodName)) {
        try {
          result = (await payDemo(result.token, instrument, details)).order;
        } catch (error) {
          paymentError = `Pedido guardado. ${error.message} Puedes consultar o reintentar el pago desde Mi pedido.`;
        }
      }
      if (result.paymentStatus === 'PAGADO') {
        try {
          await issueInvoice(result.token, data.identification);
        } catch {
          paymentError =
            'Tu compra está confirmada. Abre Ver mi pedido para obtener tu factura.';
        }
      }
      removeSession(this.draftKey);
      discardCheckout();
      if (JSON.stringify(readCart()) === JSON.stringify(items)) {
        try {
          this.cart.clear();
        } catch {
          this.feedback.show(
            'Tu pedido está guardado. No se pudo vaciar la bolsa.',
          );
        }
      }
      this.order = result;
      this.feedback.show(
        paymentError ||
          (result.paymentStatus === 'PAGADO'
            ? 'Pedido exitoso. Pago exitoso. Tu factura está disponible desde Mi pedido.'
            : 'Pedido registrado. Puedes seguirlo desde Mi cuenta.'),
        Boolean(paymentError),
      );
    } catch (error) {
      if (error.detalles?.some((detail) => FIELDS.includes(detail.campo)))
        this.step = 0;
      const readable =
        error.status === 409 && /modelo V4/.test(error.message)
          ? new Error(
              'No se pudo registrar el pedido porque hay datos en conflicto. Tu bolsa y datos se conservan. Revisa tu identificación o inténtalo de nuevo.',
            )
          : error;
      this.feedback.fail(readable);
      if (pendingOrderCode())
        this.feedback.show(
          `${readable.message} Conservamos tu referencia para consultar o reintentar el mismo pedido.`,
          true,
        );
      const errors = { ...this.errors };
      for (const detail of error.detalles || [])
        errors[detail.campo] = detail.mensaje;
      this.errors = errors;
    } finally {
      this.busy = false;
    }
  }

  invalid = (name) => (this.errors[name] ? 'true' : 'false');
  hidden = (index) => this.step !== index;

  <template>
    {{#if this.order}}
      <PurchaseComplete @order={{this.order}} />
    {{else}}
      <div class="purchase-heading">
        <LinkTo @route="carrito">← Volver a mi bolsa</LinkTo>
        <h1>FINALIZAR COMPRA</h1>
        <p>Elige la entrega, tu método de pago y revisa el pedido.</p>
      </div>
      <nav class="purchase-steps" aria-label="Pasos de compra">
        <LinkTo @route="carrito">01 Bolsa</LinkTo>
        {{#each this.steps as |s|}}
          <button
            type="button"
            aria-current={{s.current}}
            disabled={{s.disabled}}
            {{on "click" (fn this.goTo s.index)}}
          >{{s.label}}</button>
        {{/each}}
      </nav>
      <div class="checkout-layout purchase-layout">
        <form
          id="checkout"
          class="checkout-form"
          novalidate
          aria-busy={{if this.busy "true" "false"}}
          {{this.setup}}
          {{on "submit" this.submit}}
          {{on "input" this.saveDraft}}
        >
          <fieldset hidden={{this.hidden 0}} disabled={{this.hidden 0}}>
            <legend {{focusOn (eq this.step 0)}}>DATOS Y ENTREGA</legend>
            <div class="purchase-field-pair">
              <div class="field"><label for="name">Nombre completo</label><input
                  id="name"
                  name="name"
                  autocomplete="name"
                  maxlength="80"
                  required
                  value={{this.draft.name}}
                  {{fieldRule "name"}}
                  aria-invalid={{this.invalid "name"}}
                  aria-describedby="name-error"
                  {{on "blur" this.validate}}
                /><FieldError
                  @id="name-error"
                  @message={{this.errors.name}}
                /></div>
              <div class="field"><label for="email">Correo electrónico</label><input
                  id="email"
                  name="email"
                  readonly
                  type="email"
                  autocomplete="email"
                  maxlength="120"
                  required
                  value={{this.draft.email}}
                  aria-invalid={{this.invalid "email"}}
                  aria-describedby="email-error"
                /><FieldError
                  @id="email-error"
                  @message={{this.errors.email}}
                /></div>
            </div>
            <div class="field"><label for="phone">Teléfono de contacto</label><input
                id="phone"
                name="phone"
                type="tel"
                autocomplete="tel"
                placeholder="09XXXXXXXX"
                required
                value={{this.draft.phone}}
                {{fieldRule "phone"}}
                aria-invalid={{this.invalid "phone"}}
                aria-describedby="phone-error"
                {{on "blur" this.validate}}
              /><FieldError
                @id="phone-error"
                @message={{this.errors.phone}}
              /></div>
            <input type="hidden" name="deliveryMode" value="ENVIO" />
            <div class="field"><label for="identification">Cédula (10 dígitos) o
                RUC (13 dígitos) del comprador</label><input
                id="identification"
                name="identification"
                required
                value={{this.draft.identification}}
                {{fieldRule "identification"}}
                aria-invalid={{this.invalid "identification"}}
                aria-describedby="identification-error"
                {{on "blur" this.validate}}
              /><FieldError
                @id="identification-error"
                @message={{this.errors.identification}}
              /></div>
            <div class="field" id="address-field"><label for="address">Dirección
                y ciudad</label><textarea
                id="address"
                name="address"
                autocomplete="street-address"
                minlength="10"
                maxlength="300"
                rows="3"
                required
                value={{this.draft.address}}
                aria-invalid={{this.invalid "address"}}
                aria-describedby="address-error"
                {{on "blur" this.validate}}
              ></textarea><FieldError
                @id="address-error"
                @message={{this.errors.address}}
              /></div>
            <button
              type="button"
              class="button purchase-next"
              {{on "click" this.next}}
            >CONTINUAR AL PAGO →</button>
          </fieldset>
          <fieldset
            hidden={{this.hidden 1}}
            disabled={{this.hidden 1}}
            {{on "input" this.paymentInput}}
          >
            <legend {{focusOn (eq this.step 1)}}>¿CÓMO QUIERES PAGAR?</legend>
            <div class="payment-options">
              {{#each this.methods as |m|}}
                <label
                  class="payment-option"
                  data-payment-kind={{m.nombre}}
                ><input
                    type="radio"
                    id="payment-{{m.codMetodoPago}}"
                    name="paymentMethodId"
                    value={{m.codMetodoPago}}
                    required
                    checked={{eq m.codMetodoPago this.methodId}}
                    {{on "change" (fn this.chooseMethod m.codMetodoPago)}}
                  /><span><strong>{{m.label}}</strong><small
                    >{{m.hint}}</small></span></label>
              {{/each}}
            </div>
            <div
              id="demo-card-options"
              hidden={{if (eq this.method.nombre "TARJETA") false true}}
            >
              <CardWallet />
            </div>
            <div
              id="transfer-bank-options"
              hidden={{if (eq this.method.nombre "TRANSFERENCIA") false true}}
            ><TransferFields /></div>
            <div class="purchase-actions">
              <button type="button" {{on "click" this.back}}>← Volver a entrega</button>
              <button
                type="button"
                class="button purchase-next"
                disabled={{if this.methods.length false true}}
                {{on "click" this.next}}
              >REVISAR PEDIDO →</button>
            </div>
          </fieldset>
          <fieldset hidden={{this.hidden 2}} disabled={{this.hidden 2}}>
            <legend {{focusOn (eq this.step 2)}}>REVISA TU COMPRA</legend>
            <div id="checkout-review">
              <section class="purchase-review-block">
                <h2>ENTREGA</h2>
                <p>{{this.draft.name}}</p>
                <p>{{this.draft.email}} · {{this.draft.phone}}</p>
                <p>{{this.draft.address}}</p>
                <button
                  type="button"
                  class="text-button"
                  {{on "click" (fn this.goTo 0)}}
                >Editar entrega</button>
              </section>
              <section class="purchase-review-block">
                <h2>PAGO</h2>
                <p>{{this.methodLabel}}</p>
                <button
                  type="button"
                  class="text-button"
                  {{on "click" (fn this.goTo 1)}}
                >Cambiar método</button>
              </section>
            </div>
            <label class="check"><input
                id="consent"
                name="consent"
                type="checkbox"
                required
              /><span>He revisado los artículos, los importes y las condiciones
                de entrega y pago.</span></label>
            <div class="purchase-actions">
              <button type="button" {{on "click" this.back}}>← Cambiar pago</button>
              <button
                type="submit"
                class="button"
                disabled={{if this.canSubmit false true}}
              >CONFIRMAR PEDIDO</button>
            </div>
          </fieldset>
        </form>
        <aside
          class="order-summary purchase-summary"
          aria-label="Resumen de compra"
          {{this.quote this.cart.revision}}
        >
          <h2>TU PEDIDO</h2>
          <div
            id="summary"
            aria-live="polite"
            aria-busy={{if this.amounts "false" "true"}}
          >
            {{#if this.invalidCart}}
              <p>Tu bolsa está vacía o tiene prendas sin stock.</p>
              <LinkTo @route="carrito">Revisar la bolsa</LinkTo>
            {{else if this.amounts}}
              <OrderSummary
                @rows={{this.rows}}
                @amounts={{this.amounts}}
                @deliveryMode="ENVIO"
              />
            {{else}}
              {{this.summaryText}}
            {{/if}}
          </div>
          <p class="purchase-note">Precios en USD con IVA incluido. El pago se
            confirma por separado.</p>
        </aside>
      </div>
    {{/if}}
  </template>
}
