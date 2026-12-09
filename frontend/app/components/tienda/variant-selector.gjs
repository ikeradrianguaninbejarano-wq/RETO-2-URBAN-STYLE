import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import {
  sizesFor,
  colorsFor,
  availability,
} from 'frontend/utils/variant-selection';
import eq from 'frontend/helpers/eq';

// Selector de talla y color con la disponibilidad de la combinación elegida.
// Avisa la variante elegida con @onChange(variant).
export default class VariantSelector extends Component {
  @tracked size = this.args.initial?.size ?? '';
  @tracked index = this.initialIndex();

  initialIndex() {
    const { product, initial } = this.args;
    if (!initial) return '';
    const found = product.variants.findIndex(
      (v) => v.size === initial.size && v.color === initial.color,
    );
    return found < 0 ? '' : String(found);
  }

  get sizes() {
    return sizesFor(this.args.product);
  }

  get colors() {
    return this.size
      ? colorsFor(this.args.product, this.size).map((v) => ({
          ...v,
          value: String(v.index),
        }))
      : [];
  }

  get variant() {
    return /^\d+$/.test(this.index)
      ? this.args.product.variants[Number(this.index)]
      : undefined;
  }

  get message() {
    return availability(this.variant);
  }

  get unavailable() {
    return Boolean(this.variant && !this.variant.stock);
  }

  @action chooseSize(event) {
    this.size = event.target.value;
    this.index = '';
    this.args.onChange?.(undefined);
  }

  @action chooseColor(event) {
    this.index = event.target.value;
    this.args.onChange?.(this.variant);
  }

  <template>
    <div class="variant-selector" data-variant-selector={{@product.id}}>
      <label for="{{@prefix}}-size">Talla<select
          id="{{@prefix}}-size"
          name="size"
          data-variant-size
          required
          {{on "change" this.chooseSize}}
        >
          <option value="">Elige tu talla</option>
          {{#each this.sizes as |size|}}
            <option
              value={{size}}
              selected={{eq size this.size}}
            >{{size}}</option>
          {{/each}}
        </select></label>
      <label
        for="{{@prefix}}-color"
        data-color-field
        hidden={{if this.size false true}}
      >Color<select
          id="{{@prefix}}-color"
          name="variant"
          data-variant-color
          required
          disabled={{if this.size false true}}
          {{on "change" this.chooseColor}}
        >
          {{#if this.size}}
            <option value="">Elige un color</option>
            {{#each this.colors as |v|}}
              <option
                value={{v.value}}
                selected={{eq v.value this.index}}
              >{{v.color}}{{#unless v.stock}} · Sin stock{{/unless}}</option>
            {{/each}}
          {{else}}
            <option value="">Primero elige una talla</option>
          {{/if}}
        </select></label>
      <p
        class="variant-availability {{if this.unavailable 'is-unavailable'}}"
        data-variant-stock
        role="status"
        aria-live="polite"
      >{{this.message}}</p>
    </div>
  </template>
}
