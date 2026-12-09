import Component from '@glimmer/component';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';

// Botones − / + y campo de cantidad de una prenda de la bolsa.
export default class QuantityControl extends Component {
  get max() {
    return Math.min(20, this.args.row.v?.stock ?? 0);
  }

  get name() {
    return this.args.row.p?.name || 'prenda';
  }

  get inputId() {
    return `${this.args.drawer ? 'drawer-qty' : 'qty'}-${this.args.index}`;
  }

  get atMin() {
    return this.args.row.quantity === 1;
  }

  get atMax() {
    return this.args.row.quantity >= this.max;
  }

  @action step(delta) {
    const next = this.args.row.quantity + delta;
    if (next >= 1 && next <= this.max)
      this.args.onChange(this.args.index, next);
  }

  @action change(event) {
    if (!event.target.checkValidity()) {
      event.target.reportValidity();
      return;
    }
    this.args.onChange(this.args.index, Number(event.target.value));
  }

  <template>
    <div class="quantity-control">
      <button
        type="button"
        aria-label="Reducir cantidad de {{this.name}}"
        disabled={{this.atMin}}
        {{on "click" (fn this.step -1)}}
      >−</button>
      <label class="visually-hidden" for={{this.inputId}}>Cantidad de
        {{this.name}}</label>
      <input
        id={{this.inputId}}
        type="number"
        min="1"
        max={{this.max}}
        value={{@row.quantity}}
        {{on "change" this.change}}
      />
      <button
        type="button"
        aria-label="Aumentar cantidad de {{this.name}}"
        disabled={{this.atMax}}
        {{on "click" (fn this.step 1)}}
      >+</button>
    </div>
  </template>
}
