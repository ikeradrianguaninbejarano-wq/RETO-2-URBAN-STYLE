import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import ModuleHeading from 'frontend/components/admin/module-heading';
import ProductForm from 'frontend/components/admin/productos/product-form';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import UxSelect from 'frontend/components/ui/ux-select';
import UxEmpty from 'frontend/components/ui/ux-empty';
import money from 'frontend/helpers/money';
import * as business from 'frontend/utils/business';
import { uploadManagedProductImage } from 'frontend/utils/catalog';

const STATES = [
  ['true', 'Activa'],
  ['false', 'Inactiva'],
];

// Ficha completa de un producto: datos, variantes, fotografía y vista pública.
export default class ProductDetail extends Component {
  @service workspace;
  states = STATES;

  get p() {
    return this.args.product;
  }

  get m() {
    return this.workspace.metadata;
  }

  get sizes() {
    return this.m.sizes.map((x) => [x.codTalla, x.nombre]);
  }

  get colors() {
    return this.m.colors.map((x) => [x.codColor, x.nombre]);
  }

  get variants() {
    return this.m.variants
      .filter((v) => v.codProducto === this.p.codProducto)
      .map((v) => ({
        ...v,
        size: this.m.sizes.find((x) => x.codTalla === v.codTalla)?.nombre || '',
        color:
          this.m.colors.find((x) => x.codColor === v.codColor)?.nombre || '',
        active: String(v.activo),
      }));
  }

  @action async saveVariant(values) {
    const id = Number(values.id);
    await this.workspace.perform('variant', values, [], () =>
      business.send(
        '/variantes' + (id ? '/' + id : ''),
        {
          productId: Number(values.productId),
          sizeId: Number(values.sizeId),
          colorId: Number(values.colorId),
          sku: values.sku,
          minimum: Number(values.minimum),
          active: values.active === 'true',
        },
        id ? 'put' : 'post',
      ),
    );
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  @action async uploadImage(values, form) {
    await this.workspace.perform('product-image', { alt: values.alt }, [], () =>
      uploadManagedProductImage(
        this.p.codProducto,
        new FormData(form).get('image'),
        values.alt,
        values.principal === 'on',
      ),
    );
    await this.workspace.reload('Cambios guardados correctamente.');
  }

  <template>
    <ModuleHeading
      @title={{this.p.nombre}}
      @description="Información, publicación, fotografías y variantes en un solo lugar."
    >
      <button type="button" class="ux-secondary" {{on "click" @onBack}}>← Volver</button>
    </ModuleHeading>
    <div class="ux-detail-grid">
      <div>
        <ProductForm @product={{this.p}} />
        <UxForm
          @op="variant"
          @title="Añadir variante"
          @button="Crear variante"
          @reset={{true}}
          @onSubmit={{this.saveVariant}}
        >
          <input type="hidden" name="productId" value={{this.p.codProducto}} />
          <UxSelect @name="sizeId" @label="Talla" @options={{this.sizes}} />
          <UxSelect @name="colorId" @label="Color" @options={{this.colors}} />
          <UxField
            @label="SKU único"
            @name="sku"
            required
            pattern="[A-Za-z0-9_\-]{2,80}"
            maxlength="80"
          />
          <UxField
            @label="Stock mínimo"
            @name="minimum"
            @type="number"
            @value="3"
            min="0"
            max="100000"
            required
          />
          <input type="hidden" name="active" value="true" />
        </UxForm>
        <section class="ux-card">
          <h2>Variantes existentes</h2>
          {{#each this.variants as |v|}}
            <details class="ux-card"><summary>{{v.sku}}
                ·
                {{v.size}}
                /
                {{v.color}}</summary>
              <UxForm
                @op="variant"
                @title="Editar variante"
                @button="Guardar variante"
                @onSubmit={{this.saveVariant}}
              >
                <input type="hidden" name="id" value={{v.codVariante}} />
                <input type="hidden" name="productId" value={{v.codProducto}} />
                <input type="hidden" name="sizeId" value={{v.codTalla}} />
                <input type="hidden" name="colorId" value={{v.codColor}} />
                <UxField
                  @label="SKU"
                  @name="sku"
                  @value={{v.sku}}
                  required
                  pattern="[A-Za-z0-9_\-]{2,80}"
                />
                <UxField
                  @label="Mínimo"
                  @name="minimum"
                  @type="number"
                  @value={{v.stockMinimo}}
                  min="0"
                  max="100000"
                  required
                />
                <UxSelect
                  @name="active"
                  @label="Estado"
                  @options={{this.states}}
                  @value={{v.active}}
                  @noEmpty={{true}}
                />
              </UxForm>
            </details>
          {{else}}
            <UxEmpty @title="Sin variantes" />
          {{/each}}
          <p class="ux-muted">La variante nace sin existencias. Incorpora
            unidades desde una recepción.</p>
        </section>
      </div>
      <aside>
        <section class="ux-card">
          <h2>Vista pública</h2>
          {{#if @publicProduct}}
            <img
              class="ux-product-preview"
              src={{@publicProduct.image}}
              alt={{this.p.nombre}}
            />
            <p>{{money @publicProduct.price}} · IVA incluido</p>
            <p class="ux-muted">Fotografía y precio consultados desde el
              catálogo público.</p>
          {{else}}
            <p>El producto está inactivo. Puedes reactivarlo desde su ficha.</p>
          {{/if}}
          {{#unless this.variants.length}}
            <p class="ux-notice">Faltan variantes para que se pueda comprar.</p>
          {{/unless}}
        </section>
        <UxForm
          @op="product-image"
          @title="Fotografía"
          @button="Subir fotografía"
          @onSubmit={{this.uploadImage}}
        >
          <input type="hidden" name="id" value={{this.p.codProducto}} />
          <UxField
            @label="Archivo JPEG, PNG o WebP"
            @name="image"
            @type="file"
            accept="image/jpeg,image/png,image/webp"
            required
          />
          <UxField
            @label="Descripción de la imagen"
            @name="alt"
            @value={{this.p.nombre}}
            maxlength="200"
            required
          />
          <label class="ux-check"><input
              type="checkbox"
              name="principal"
              checked
            />
            Usar como principal</label>
          <p class="ux-muted">Hasta 5 MB, sin animación. Se normaliza a WebP.</p>
        </UxForm>
      </aside>
    </div>
  </template>
}
