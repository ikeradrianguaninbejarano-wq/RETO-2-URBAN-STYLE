import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import * as business from 'frontend/utils/business';
import { toCents } from 'frontend/utils/business-data';
import { formLines } from 'frontend/utils/admin-forms';

let nextLine = 1;
const newLine = (values = {}) => ({
  key: nextLine++,
  quantity: '1',
  taxRate: '15',
  ...values,
});

// Nueva compra a proveedor con una o varias variantes (solo administración).
export default class PurchaseForm extends Component {
  @service workspace;
  @tracked lines = [newLine()];

  get m() {
    return this.workspace.metadata;
  }

  get suppliers() {
    return this.m.suppliers.map((x) => [x.codProveedor, x.nombre]);
  }

  get variants() {
    return this.m.variants.map((r) => [r.codVariante, r.sku]);
  }

  @action add() {
    this.lines = [...this.lines, newLine()];
  }

  @action remove(key) {
    if (this.lines.length > 1)
      this.lines = this.lines.filter((line) => line.key !== key);
  }

  // Si la creación quedó pendiente, se vuelven a mostrar sus líneas.
  @action restore(form, pending) {
    if (pending.lines?.length)
      this.lines = pending.lines.map((values) => newLine(values));
  }

  @action async create(values, form) {
    const items = [...form.querySelectorAll('[data-purchase-line]')].map(
      (line) => ({
        variantId: Number(line.querySelector('[name="variantId"]').value),
        quantity: Number(line.querySelector('[name="quantity"]').value),
        cost: toCents(line.querySelector('[name="cost"]').value),
        taxRate: Number(line.querySelector('[name="taxRate"]').value) / 100,
      }),
    );
    await this.workspace.perform(
      'purchase',
      values,
      formLines(form),
      (operationKey) =>
        business.send('/compras', {
          operationKey,
          supplierId: Number(values.supplierId),
          items,
          note: values.note,
        }),
    );
    this.lines = [newLine()];
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  <template>
    <UxForm
      @op="purchase"
      @title="Nueva compra"
      @button="Crear compra"
      @onSubmit={{this.create}}
      @onRestore={{this.restore}}
    >
      <UxSelect
        @name="supplierId"
        @label="Proveedor"
        @options={{this.suppliers}}
      />
      <div class="ux-wide" id="ux-purchase-lines">
        {{#each this.lines key="key" as |line|}}
          <div class="ux-line" data-purchase-line>
            <UxSelect
              @name="variantId"
              @label="Variante / SKU"
              @options={{this.variants}}
              @value={{line.variantId}}
            />
            <UxField
              @label="Cantidad"
              @name="quantity"
              @type="number"
              @value={{line.quantity}}
              min="1"
              max="10000"
              required
            />
            <UxField
              @label="Costo unitario USD"
              @name="cost"
              @type="number"
              @value={{line.cost}}
              min="0"
              step="0.01"
              required
            />
            <UxField
              @label="IVA %"
              @name="taxRate"
              @type="number"
              @value={{line.taxRate}}
              min="0"
              max="100"
              step="0.01"
              required
            />
            <button
              type="button"
              class="ux-link"
              {{on "click" (fn this.remove line.key)}}
            >Quitar</button>
          </div>
        {{/each}}
      </div>
      <button type="button" class="ux-secondary" {{on "click" this.add}}>Añadir
        variante</button>
      <UxField @label="Observación" @name="note" maxlength="300" />
    </UxForm>
  </template>
}
