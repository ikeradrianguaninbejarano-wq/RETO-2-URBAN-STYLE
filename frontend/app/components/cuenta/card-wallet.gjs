import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { modifier } from 'ember-modifier';
import {
  loadCards,
  saveCard,
  removeCard,
  assertCardSession,
  validateCardFields,
  cardErrors,
  digitsOnly,
  groupCardNumber,
  holderChars,
  expiryYears,
} from 'frontend/utils/cards';
import FieldError from 'frontend/components/ui/field-error';
import eq from 'frontend/helpers/eq';
import { session } from 'frontend/utils/session';

const pad = (value) => String(value).padStart(2, '0');
const MONTHS = Array.from({ length: 12 }, (_, i) => pad(i + 1));
const EMPTY = { number: '', holder: '', month: '', year: '', securityCode: '' };

// Tarjetas de prueba guardadas en la cuenta. Con @payment se elige una para pagar.
export default class CardWallet extends Component {
  @service feedback;
  @tracked cards = null;
  @tracked loaded = false;
  @tracked status = '';
  @tracked selected = null;
  @tracked busy = false;
  @tracked newOpen = false;
  // Datos de la tarjeta nueva: el número se guarda solo con dígitos.
  @tracked values = { ...EMPTY };
  months = MONTHS;
  years = expiryYears();
  owner = session()?.user.id;
  root = null;

  get payment() {
    return this.args.payment !== false;
  }

  get rows() {
    return (this.cards || []).map((card) => ({
      ...card,
      expiry: `${pad(card.month)}/${card.year}`,
    }));
  }

  setup = modifier((element) => {
    this.root = element;
    Promise.resolve().then(() => this.load());
  });

  async load(selected) {
    try {
      assertCardSession(this.owner);
      const cards = await loadCards();
      assertCardSession(this.owner);
      this.cards = cards;
      this.loaded = true;
      this.newOpen = !cards.length;
      if (selected) this.selected = selected;
    } catch (error) {
      this.showError(error);
      this.cards = this.cards || [];
      this.loaded = true;
    }
  }

  showError(error) {
    this.status =
      error.status === 401
        ? 'Tu sesión venció. Inicia sesión de nuevo para continuar con tus tarjetas.'
        : error.message;
  }

  input = (name) => this.root.querySelector(`[name="${name}"]`);

  get errors() {
    return cardErrors(this.values);
  }

  get cardNumberText() {
    return groupCardNumber(this.values.number);
  }

  // Deshabilita el botón mientras falte un dato o alguno tenga error.
  get cannotSave() {
    const full = cardErrors(this.values, { complete: true });
    return this.busy || Object.values(full).some(Boolean);
  }

  updateField(field, value) {
    this.values = { ...this.values, [field]: value };
    this.status = '';
  }

  // Filtra en cada "input" (incluye pegar): es imposible ver una letra en el campo.
  @action typeNumber(event) {
    const digits = digitsOnly(event.target.value, 16);
    event.target.value = groupCardNumber(digits);
    this.updateField('number', digits);
  }

  @action typeHolder(event) {
    const clean = holderChars(event.target.value).slice(0, 80);
    if (clean !== event.target.value) event.target.value = clean;
    this.updateField('holder', clean);
  }

  @action typeSecurity(event) {
    const digits = digitsOnly(event.target.value, 3);
    if (digits !== event.target.value) event.target.value = digits;
    this.updateField('securityCode', digits);
  }

  @action chooseExpiry(field, event) {
    this.updateField(field, event.target.value);
  }

  @action choose(id) {
    this.selected = id;
    this.newOpen = false;
    const security = this.input('cardSecurityCode');
    if (security) security.value = '';
    this.values = { ...this.values, securityCode: '' };
  }

  @action toggleNew(event) {
    this.newOpen = event.target.open;
    if (this.newOpen) this.status = '';
  }

  @action async save() {
    try {
      assertCardSession(this.owner);
      const values = {
        number: this.values.number,
        holder: this.values.holder.trim(),
        month: Number(this.values.month),
        year: Number(this.values.year),
        securityCode: this.input('cardSecurityCode').value,
      };
      validateCardFields(values);
      this.busy = true;
      this.status = 'Guardando tarjeta…';
      const card = await saveCard(values);
      await this.load(card.id);
      if (this.payment)
        this.input('cardSecurityCode').value = values.securityCode;
      for (const name of ['cardNumber', 'cardHolder'])
        if (this.input(name)) this.input(name).value = '';
      this.values = {
        ...EMPTY,
        securityCode: this.payment ? values.securityCode : '',
      };
      if (!this.payment) this.input('cardSecurityCode').value = '';
      this.status = 'Tarjeta guardada en tu cuenta.';
    } catch (error) {
      this.showError(error);
    } finally {
      this.busy = false;
    }
  }

  @action async remove(id) {
    try {
      assertCardSession(this.owner);
      this.busy = true;
      await removeCard(id);
      if (this.selected === id) this.selected = null;
      await this.load();
      this.status = 'Tarjeta eliminada.';
    } catch (error) {
      this.showError(error);
    } finally {
      this.busy = false;
    }
  }

  isSelected = (id) => this.selected === id;

  <template>
    <div
      id="card-wallet-root"
      aria-busy={{if this.loaded "false" "true"}}
      {{this.setup}}
    >
      {{#if this.loaded}}
        <div
          class="card-wallet"
          data-card-wallet
          data-payment={{if this.payment "true" "false"}}
        >
          <h3>{{if this.payment "Elige tu tarjeta" "Mis tarjetas"}}</h3>
          <div class="saved-cards">
            {{#each this.rows as |card|}}
              <div class="saved-card">
                {{#if this.payment}}
                  <label><input
                      type="radio"
                      name="cardId"
                      value={{card.id}}
                      checked={{this.isSelected card.id}}
                      {{on "change" (fn this.choose card.id)}}
                    /><span><strong>{{card.brand}}
                        · ••••
                        {{card.last4}}</strong><small>{{card.holder}}
                        · Vence
                        {{card.expiry}}</small></span></label>
                {{else}}
                  <span><strong>{{card.brand}}
                      · ••••
                      {{card.last4}}</strong><small>{{card.holder}}
                      · Vence
                      {{card.expiry}}</small></span>
                {{/if}}
                <button
                  type="button"
                  class="text-button"
                  aria-label="Eliminar tarjeta terminada en {{card.last4}}"
                  disabled={{this.busy}}
                  {{on "click" (fn this.remove card.id)}}
                >Eliminar</button>
              </div>
            {{else}}
              <p>Aún no tienes tarjetas guardadas. Añade una para continuar.</p>
            {{/each}}
          </div>
          <details
            class="new-card"
            open={{this.newOpen}}
            {{on "toggle" this.toggleNew}}
          >
            <summary>Añadir una tarjeta</summary>
            <div class="card-fields">
              <label>Número de tarjeta<input
                  name="cardNumber"
                  inputmode="numeric"
                  autocomplete="off"
                  maxlength="19"
                  placeholder="0000 0000 0000 0000"
                  value={{this.cardNumberText}}
                  aria-invalid={{if this.errors.number "true" "false"}}
                  aria-describedby="card-number-error"
                  {{on "input" this.typeNumber}}
                /></label>
              <FieldError
                @id="card-number-error"
                @message={{this.errors.number}}
              />
              <label>Nombre del titular<input
                  name="cardHolder"
                  autocomplete="cc-name"
                  maxlength="80"
                  placeholder="Como aparece en la tarjeta"
                  aria-invalid={{if this.errors.holder "true" "false"}}
                  aria-describedby="card-holder-error"
                  {{on "input" this.typeHolder}}
                /></label>
              <FieldError
                @id="card-holder-error"
                @message={{this.errors.holder}}
              />
              <div class="card-expiry">
                <label>Mes de vencimiento<select
                    name="cardMonth"
                    aria-describedby="card-expiry-error"
                    {{on "change" (fn this.chooseExpiry "month")}}
                  >
                    <option value="">MM</option>
                    {{#each this.months as |m|}}
                      <option
                        value={{m}}
                        selected={{eq m this.values.month}}
                      >{{m}}</option>
                    {{/each}}
                  </select></label>
                <label>Año de vencimiento<select
                    name="cardYear"
                    aria-describedby="card-expiry-error"
                    {{on "change" (fn this.chooseExpiry "year")}}
                  >
                    <option value="">AAAA</option>
                    {{#each this.years as |y|}}
                      <option
                        value={{y}}
                        selected={{eq (asText y) this.values.year}}
                      >{{y}}</option>
                    {{/each}}
                  </select></label>
              </div>
              <FieldError
                @id="card-expiry-error"
                @message={{this.errors.expiry}}
              />
              <small>Número de 16 dígitos. Se conservan el titular, el
                vencimiento y los últimos cuatro dígitos; el código de seguridad
                nunca se guarda.</small>
            </div>
          </details>
          <label class="card-security">Código de seguridad<input
              name="cardSecurityCode"
              type="password"
              inputmode="numeric"
              autocomplete="off"
              maxlength="3"
              placeholder="CVV"
              aria-describedby="card-security-error"
              {{on "input" this.typeSecurity}}
            /><small>Se solicita en cada compra y nunca se guarda.</small></label>
          <FieldError
            @id="card-security-error"
            @message={{this.errors.securityCode}}
          />
          <button
            type="button"
            class="button wallet-save"
            disabled={{this.cannotSave}}
            {{on "click" this.save}}
          >{{if
              this.payment
              "GUARDAR Y USAR TARJETA"
              "GUARDAR TARJETA"
            }}</button>
          <p
            class="card-wallet-status"
            role="status"
            aria-live="polite"
          >{{this.status}}</p>
        </div>
      {{else}}
        Consultando tus tarjetas…
      {{/if}}
    </div>
  </template>
}

function asText(value) {
  return `${value}`;
}
