import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import FieldError from 'frontend/components/ui/field-error';
import * as business from 'frontend/utils/business';
import { toCents } from 'frontend/utils/business-data';
import { formLines, cents } from 'frontend/utils/admin-forms';
import { money } from 'frontend/utils/format';

// IVA de compras fijo; el backend ignora cualquier otro valor.
export const PURCHASE_TAX_RATE = 0.15;

let nextLine = 1;

// Línea editable de la compra: variante, cantidad y costo unitario (sin IVA).
class Line {
  key = nextLine++;
  @tracked variantId;
  @tracked quantity;
  @tracked cost;

  constructor(values = {}) {
    this.variantId = values.variantId ?? '';
    this.quantity = values.quantity ?? '1';
    this.cost = values.cost ?? '';
  }
}

// Valida una línea: cantidad entera > 0, costo > 0 y menor que el precio de venta.
export function lineError(line, variant) {
  const quantity = Number(line.quantity);
  if (line.quantity !== '' && (!Number.isInteger(quantity) || quantity < 1))
    return 'La cantidad debe ser un número entero mayor que 0.';
  if (line.cost === '' || line.cost === undefined) return '';
  let cost;
  try {
    cost = toCents(line.cost);
  } catch (error) {
    return error.message;
  }
  if (cost <= 0) return 'El costo unitario debe ser mayor que 0.';
  if (variant?.precioVenta != null && cost >= cents(variant.precioVenta))
    return `El costo debe ser menor que el precio de venta (${money(cents(variant.precioVenta))}).`;
  return '';
}

// Nueva compra a proveedor con una o varias variantes (solo administración).
export default class PurchaseForm extends Component {
  @service workspace;
  @tracked lines = [new Line()];

  get m() {
    return this.workspace.metadata;
  }

  get suppliers() {
    return this.m.suppliers.map((x) => [x.codProveedor, x.nombre]);
  }

  get variants() {
    return this.m.variants.map((r) => [
      r.codVariante,
      r.producto ? `${r.sku} · ${r.producto}` : r.sku,
    ]);
  }

  variant(line) {
    return this.m.variants.find(
      (v) => String(v.codVariante) === String(line.variantId),
    );
  }

  get rows() {
    return this.lines.map((line) => {
      const variant = this.variant(line);
      return {
        line,
        price:
          variant?.precioVenta != null
            ? `Precio de venta: ${money(cents(variant.precioVenta))} (sin IVA)`
            : 'Elige una variante para ver su precio de venta.',
        error: lineError(line, variant),
      };
    });
  }

  get hasErrors() {
    return this.rows.some((row) => row.error);
  }

  @action add() {
    this.lines = [...this.lines, new Line()];
  }

  @action remove(key) {
    if (this.lines.length > 1)
      this.lines = this.lines.filter((line) => line.key !== key);
  }

  @action update(line, field, event) {
    line[field] = event.target.value;
  }

  // Si la creación quedó pendiente, se vuelven a mostrar sus líneas.
  @action restore(form, pending) {
    if (pending.lines?.length)
      this.lines = pending.lines.map((values) => new Line(values));
  }

  @action async create(values, form) {
    if (this.hasErrors)
      throw new Error('Corrige los costos marcados antes de crear la compra.');
    const items = [...form.querySelectorAll('[data-purchase-line]')].map(
      (line) => ({
        variantId: Number(line.querySelector('[name="variantId"]').value),
        quantity: Number(line.querySelector('[name="quantity"]').value),
        cost: toCents(line.querySelector('[name="cost"]').value),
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
    this.lines = [new Line()];
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  <template>
    <UxForm
      @op="purchase"
      @title="Nueva compra"
      @button="Crear compra"
      @disabled={{this.hasErrors}}
      @onSubmit={{this.create}}
      @onRestore={{this.restore}}
    >
      <UxSelect
        @name="supplierId"
        @label="Proveedor"
        @options={{this.suppliers}}
      />
      <div class="ux-wide" id="ux-purchase-lines">
        {{#each this.rows key="line.key" as |row|}}
          <div class="ux-line" data-purchase-line>
            <UxSelect
              @name="variantId"
              @label="Variante / SKU"
              @options={{this.variants}}
              @value={{row.line.variantId}}
              {{on "change" (fn this.update row.line "variantId")}}
            />
            <UxField
              @label="Cantidad"
              @name="quantity"
              @type="number"
              @value={{row.line.quantity}}
              min="1"
              max="10000"
              step="1"
              required
              {{on "input" (fn this.update row.line "quantity")}}
            />
            <UxField
              @label="Costo unitario USD (sin IVA)"
              @name="cost"
              @type="number"
              @value={{row.line.cost}}
              min="0.01"
              step="0.01"
              required
              aria-invalid={{if row.error "true" "false"}}
              {{on "input" (fn this.update row.line "cost")}}
            />
            <p class="ux-muted">{{row.price}} · IVA 15 %</p>
            <FieldError @message={{row.error}} />
            <button
              type="button"
              class="ux-link"
              {{on "click" (fn this.remove row.line.key)}}
            >Quitar</button>
          </div>
        {{/each}}
      </div>
      <button type="button" class="ux-secondary" {{on "click" this.add}}>Añadir
        variante</button>
      <p class="ux-muted ux-wide">IVA 15 % (fijo para compras a proveedor). El
        costo unitario debe ser menor que el precio de venta de la variante.</p>
      <UxField @label="Observación" @name="note" maxlength="300" />
    </UxForm>
  </template>
}
