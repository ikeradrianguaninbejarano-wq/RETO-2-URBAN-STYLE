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
} from 'frontend/utils/cards';
import { session } from 'frontend/utils/session';

const pad = (value) => String(value).padStart(2, '0');

// Tarjetas de prueba guardadas en la cuenta. Con @payment se elige una para pagar.
export default class CardWallet extends Component {
  @service feedback;
  @tracked cards = null;
  @tracked loaded = false;
  @tracked status = '';
  @tracked selected = null;
  @tracked busy = false;
  @tracked newOpen = false;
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

  @action choose(id) {
    this.selected = id;
    this.newOpen = false;
    const security = this.input('cardSecurityCode');
    if (security) security.value = '';
  }

  @action toggleNew(event) {
    this.newOpen = event.target.open;
  }

  @action async save() {
    try {
      assertCardSession(this.owner);
      const values = {
        number: this.input('cardNumber').value,
        holder: this.input('cardHolder').value,
        month: this.input('cardMonth').value,
        year: this.input('cardYear').value,
        securityCode: this.input('cardSecurityCode').value,
      };
      if (!values.number || !values.holder || !values.month || !values.year)
        throw Error('Completa número, titular y vencimiento de la tarjeta.');
      validateCardFields(values);
      this.busy = true;
      this.status = 'Guardando tarjeta…';
      const card = await saveCard(values);
      await this.load(card.id);
      if (this.payment)
        this.input('cardSecurityCode').value = values.securityCode;
      for (const name of ['cardNumber', 'cardHolder', 'cardMonth', 'cardYear'])
        if (this.input(name)) this.input(name).value = '';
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
                  minlength="16"
                  maxlength="16"
                  pattern="[0-9]{16}"
                  placeholder="0000000000000000"
                /></label>
              <label>Nombre del titular<input
                  name="cardHolder"
                  autocomplete="cc-name"
                  maxlength="100"
                  placeholder="Como aparece en la tarjeta"
                /></label>
              <div class="card-expiry">
                <label>Mes de vencimiento<input
                    name="cardMonth"
                    type="text"
                    inputmode="numeric"
                    maxlength="2"
                    placeholder="MM"
                  /></label>
                <label>Año de vencimiento<input
                    name="cardYear"
                    type="text"
                    inputmode="numeric"
                    minlength="4"
                    maxlength="4"
                    pattern="[0-9]{4}"
                    placeholder="AAAA"
                  /></label>
              </div>
              <small>Número de 16 dígitos. Guarda tu tarjeta para próximas
                compras. Se conservan el titular, vencimiento y últimos cuatro
                dígitos.</small>
            </div>
          </details>
          <label class="card-security">Código de seguridad<input
              name="cardSecurityCode"
              type="password"
              inputmode="numeric"
              autocomplete="off"
              pattern="[0-9]{3}"
              minlength="3"
              maxlength="3"
              placeholder="CVV"
            /><small>Se solicita en cada compra y nunca se guarda.</small></label>
          <button
            type="button"
            class="button wallet-save"
            disabled={{this.busy}}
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
