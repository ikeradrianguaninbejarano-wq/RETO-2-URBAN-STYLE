import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import { api } from 'frontend/utils/api';
import { toCents } from 'frontend/utils/business-data';

const usd = new Intl.NumberFormat('es-EC', {
  style: 'currency',
  currency: 'USD',
});
const PUBLISH = [
  ['true', 'Activo'],
  ['false', 'Inactivo'],
];

// Ficha del producto (crear o editar) con vista previa del precio con IVA.
export default class ProductForm extends Component {
  @service workspace;
  @service router;
  @tracked preview =
    'El precio público se calcula con el IVA configurado en el servidor.';
  publish = PUBLISH;

  get p() {
    return this.args.product;
  }

  get m() {
    return this.workspace.metadata;
  }

  get categories() {
    return this.m.categories.map((r) => [r.codCategoria, r.nombre]);
  }

  get brands() {
    return this.m.brands.map((r) => [r.codMarca, r.nombre]);
  }

  get price() {
    return this.p ? Number(this.p.precioVenta).toFixed(2) : '';
  }

  @action previewPrice(event) {
    if (event.target.name !== 'price') return;
    const base = Number(event.target.value);
    if (!Number.isFinite(base)) return;
    const publicPrice =
      Math.round(base * 100 * (1 + Number(this.m.taxRate ?? 0.15))) / 100;
    this.preview = `Precio público estimado: ${usd.format(publicPrice)} · IVA incluido`;
  }

  body(values) {
    return {
      name: values.name,
      description: values.description,
      price: toCents(values.price),
      categoryId: Number(values.categoryId),
      brandId: Number(values.brandId),
      ...(this.p ? { active: values.active === 'true' } : {}),
    };
  }

  @action async save(values) {
    if (this.p) {
      await this.workspace.perform('product-update', values, [], () =>
        api.patch(
          `/gestion/productos/${this.p.codProducto}`,
          this.body(values),
        ),
      );
    } else {
      const created = await this.workspace.perform(
        'product-create',
        values,
        [],
        () => api.post('/gestion/productos', this.body(values)),
      );
      if (created?.id) {
        await this.workspace.refreshOptions();
        this.router.transitionTo('admin.productos', {
          queryParams: { id: created.id },
        });
        this.workspace.notify(
          'Producto creado. Añade sus variantes y fotografía.',
        );
        return '';
      }
    }
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  <template>
    <UxForm
      @op={{if this.p "product-update" "product-create"}}
      @title={{if this.p "Información del producto" "Nuevo producto"}}
      @button="Guardar producto"
      @onSubmit={{this.save}}
      {{on "input" this.previewPrice}}
    >
      {{#if this.p}}<input
          type="hidden"
          name="id"
          value={{this.p.codProducto}}
        />{{/if}}
      <UxField
        @label="Nombre"
        @name="name"
        @value={{this.p.nombre}}
        minlength="2"
        maxlength="150"
        required
      />
      <UxSelect
        @name="categoryId"
        @label="Categoría"
        @options={{this.categories}}
        @value={{this.p.codCategoria}}
      />
      <UxSelect
        @name="brandId"
        @label="Marca"
        @options={{this.brands}}
        @value={{this.p.codMarca}}
      />
      <UxField
        @label="Precio base sin IVA · USD"
        @name="price"
        @type="number"
        @value={{this.price}}
        min="0"
        step="0.01"
        required
      />
      <p class="ux-wide ux-muted">{{this.preview}}</p>
      <label class="ux-field ux-wide">Descripción<textarea
          name="description"
          maxlength="1000"
          value={{this.p.descripcion}}
        ></textarea></label>
      {{#if this.p}}
        <UxSelect
          @name="active"
          @label="Publicación"
          @options={{this.publish}}
          @value={{if this.p.activo "true" "false"}}
          @noEmpty={{true}}
        />
      {{/if}}
    </UxForm>
  </template>
}
