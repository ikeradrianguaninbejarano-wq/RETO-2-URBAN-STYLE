import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import BusinessForm from 'frontend/components/admin/business-form';
import fieldRule from 'frontend/modifiers/field-rule';
import * as business from 'frontend/utils/business';

const SUPPLIER_FIELDS = {
  name: 'nombre',
  phone: 'telefono',
  email: 'correo',
  address: 'direccion',
};

export default class AdminCatalogos extends Component {
  @service workspace;

  get m() {
    return this.workspace.metadata;
  }

  // Al elegir un proveedor existente se completan sus datos para editarlos.
  @action fillSupplier(event) {
    const supplier = this.m.suppliers.find(
      (x) => x.codProveedor === Number(event.target.value),
    );
    for (const [name, key] of Object.entries(SUPPLIER_FIELDS))
      event.target.form.elements[name].value = supplier?.[key] || '';
  }

  async save(op, values, request) {
    await this.workspace.perform(op, values, [], request);
    await this.workspace.reload('Cambios guardados correctamente.');
    return 'Guardado.';
  }

  @action supplier(values) {
    const { id, ...body } = values;
    return this.save('supplier', values, () =>
      business.send(
        '/proveedores' + (id ? '/' + id : ''),
        body,
        id ? 'put' : 'post',
      ),
    );
  }

  @action master(values) {
    return this.save('master', values, () =>
      business.send('/catalogos/' + values.kind, { name: values.name }),
    );
  }

  @action variant(values) {
    const id = Number(values.id);
    return this.save('variant', values, () =>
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
  }

  @action account(values) {
    return this.save('account', values, () =>
      business.send('/cuentas', values),
    );
  }

  <template>
    {{pageTitle "Catálogos y proveedores"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Datos de la tienda"
        @description="Proveedores, categorías, marcas, tallas, colores y cuentas financieras."
      />
      <h2>Datos de la tienda</h2>
      <p>Las categorías clasifican productos; marcas, tallas y colores son
        opciones del catálogo. Crear estos datos no añade existencias. Un
        proveedor abastece la tienda: editar sus datos no registra una compra ni
        una recepción.</p>
      <BusinessForm
        @op="supplier"
        @title="Crear o editar proveedor"
        @onSubmit={{this.supplier}}
      >
        <label>Proveedor<select name="id" {{on "change" this.fillSupplier}}>
            <option value="">Crear proveedor nuevo</option>
            {{#each this.m.suppliers as |row|}}
              <option value={{row.codProveedor}}>{{row.nombre}}
                · ID
                {{row.codProveedor}}</option>
            {{/each}}
          </select></label>
        <label>Nombre<input
            name="name"
            type="text"
            maxlength="150"
            required
            {{fieldRule "company"}}
          /></label>
        <label>Teléfono<input
            name="phone"
            type="tel"
            placeholder="09XXXXXXXX"
            {{fieldRule "phone"}}
          /></label>
        <label>Correo<input name="email" type="email" maxlength="150" /></label>
        <label>Dirección<input name="address" maxlength="300" /></label>
      </BusinessForm>
      <BusinessForm
        @op="master"
        @title="Añadir categoría, marca, talla, color o motivo"
        @onSubmit={{this.master}}
      >
        <label>Catálogo<select name="kind">
            <option value="categorias">Categorías</option>
            <option value="marcas">Marcas</option>
            <option value="tallas">Tallas</option>
            <option value="colores">Colores</option>
            <option value="motivos">Motivos de ajuste</option>
          </select></label>
        <label>Nombre<input
            name="name"
            type="text"
            maxlength="100"
            required
          /></label>
      </BusinessForm>
      <BusinessForm
        @op="variant"
        @title="Crear o editar variante"
        @onSubmit={{this.variant}}
      >
        <label>Código de variante para editar, vacío para crear<input
            name="id"
            type="number"
            min="1"
          /></label>
        <label>Código de producto<input
            name="productId"
            type="number"
            min="1"
            required
          /></label>
        <label>Talla<select name="sizeId" required>
            <option value="">Seleccionar</option>
            {{#each this.m.sizes as |row|}}<option
                value={{row.codTalla}}
              >{{row.nombre}}</option>{{/each}}
          </select></label>
        <label>Color<select name="colorId" required>
            <option value="">Seleccionar</option>
            {{#each this.m.colors as |row|}}<option
                value={{row.codColor}}
              >{{row.nombre}}</option>{{/each}}
          </select></label>
        <label>SKU único<input
            name="sku"
            type="text"
            pattern="[A-Za-z0-9_\-]{2,80}"
            required
          /></label>
        <label>Stock mínimo<input
            name="minimum"
            type="number"
            min="0"
            step="1"
            required
          /></label>
        <label>Estado<select name="active">
            <option value="true">Activa</option>
            <option value="false">Inactiva</option>
          </select></label>
      </BusinessForm>
      <BusinessForm
        @op="account"
        @title="Registrar cuenta bancaria o pasarela"
        @onSubmit={{this.account}}
      >
        <label>Nombre de la cuenta<input
            name="name"
            type="text"
            minlength="2"
            maxlength="120"
            required
          /></label>
        <label>Tipo<select name="type">
            <option value="BANCO">Banco</option>
            <option value="PASARELA">Pasarela</option>
          </select></label>
        <label>Referencia / número de cuenta<input
            name="reference"
            maxlength="150"
          /></label>
      </BusinessForm>
    </section>
  </template>
}
