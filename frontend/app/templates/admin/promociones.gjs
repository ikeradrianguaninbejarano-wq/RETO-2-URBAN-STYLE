import Component from '@glimmer/component';
import { service } from '@ember/service';

import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import BusinessForm from 'frontend/components/admin/business-form';
import UxForm from 'frontend/components/ui/ux-form';
import UxSelect from 'frontend/components/ui/ux-select';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxEmpty from 'frontend/components/ui/ux-empty';
import UxPages from 'frontend/components/ui/ux-pages';
import money from 'frontend/helpers/money';
import * as business from 'frontend/utils/business';
import { api } from 'frontend/utils/api';
import { toCents } from 'frontend/utils/business-data';

const day = (value) => String(value).slice(0, 10);

export default class AdminPromociones extends Component {
  @service workspace;

  get rows() {
    return this.args.model.result.data.map((p) => ({
      ...p,
      discount:
        p.tipoDescuento === 'PORCENTAJE'
          ? `${p.valorDescuento} %`
          : money(Math.round(Number(p.valorDescuento) * 100)),
      state: p.activa ? 'Activa' : 'Inactiva',
    }));
  }

  get choices() {
    return this.args.model.result.data.map((r) => [
      r.codPromocion,
      `${r.nombre} · ${r.codigo || 'Sin código'}`,
    ]);
  }

  get products() {
    return this.workspace.metadata.productChoices || [];
  }

  // Copia una promoción existente al formulario para editarla.
  @action edit(promo) {
    const form = document.querySelector('[data-operation="promotion"]');
    form.closest('details').open = true;
    const values = {
      id: promo.codPromocion,
      name: promo.nombre,
      code: promo.codigo || '',
      type: promo.tipoDescuento,
      value: Number(promo.valorDescuento),
      start: day(promo.fechaInicio),
      end: day(promo.fechaFin),
      minimum: Number(promo.compraMinima),
      maxUses: promo.maxUsos ?? '',
      maxUsesPerCustomer: promo.maxUsosCliente ?? '',
      active: String(promo.activa),
    };
    for (const [key, value] of Object.entries(values))
      form.elements[key].value = value;
    form.scrollIntoView({ behavior: 'smooth' });
  }

  async save(op, values, request) {
    await this.workspace.perform(op, values, [], request);
    await this.workspace.reload('Cambios guardados correctamente.');
    return 'Guardado.';
  }

  @action promotion(values) {
    return this.save('promotion', values, () =>
      business.savePromotion(values.id || null, {
        name: values.name,
        code: values.code,
        active: values.active === 'true',
        type: values.type,
        value: toCents(values.value),
        start: values.start,
        end: values.end,
        minimum: toCents(values.minimum),
        maxUses: values.maxUses ? Number(values.maxUses) : null,
        maxUsesPerCustomer: values.maxUsesPerCustomer
          ? Number(values.maxUsesPerCustomer)
          : null,
      }),
    );
  }

  @action deactivate(values) {
    return this.save('deactivate-promotion', values, async () => {
      await business.deactivatePromotion(Number(values.id));
      return {};
    });
  }

  @action eligible(values, form) {
    return this.save('promotion-products', values, () =>
      api.put(
        `/gestion/experiencia/promociones/${Number(values.promotionId)}/productos`,
        {
          productIds: new FormData(form).getAll('productIds').map(Number),
        },
      ),
    );
  }

  <template>
    {{pageTitle "Promociones"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Promociones"
        @description="Cupones con condiciones y vigencia verificadas por el servidor."
      />
      {{#if this.rows.length}}
        <div class="ux-account-grid">
          {{#each this.rows as |promo|}}
            <article class="ux-card">
              <h2>{{promo.nombre}}</h2>
              <p>{{if promo.codigo promo.codigo "Sin código"}}
                ·
                <UxBadge @value={{promo.state}} /></p>
              <p>{{promo.discount}}
                ·
                {{day promo.fechaInicio}}
                a
                {{day promo.fechaFin}}</p>
              <button
                type="button"
                class="ux-link"
                {{on "click" (fn this.edit promo)}}
              >Editar promoción</button>
            </article>
          {{/each}}
        </div>
      {{else}}
        <UxEmpty @title="Sin promociones" />
      {{/if}}
      <BusinessForm
        @op="promotion"
        @title="Crear o editar un cupón"
        @onSubmit={{this.promotion}}
      >
        <label>Código interno para editar, vacío para crear<input
            name="id"
            type="number"
            min="1"
          /></label>
        <label>Nombre<input
            name="name"
            type="text"
            minlength="2"
            maxlength="100"
            required
          /></label>
        <label>Código de cupón<input
            name="code"
            type="text"
            pattern="[A-Z0-9_\-]+"
            maxlength="30"
            required
          /></label>
        <label>Tipo<select name="type">
            <option value="PORCENTAJE">Porcentaje</option>
            <option value="MONTO">Importe en USD</option>
          </select></label>
        <label>Descuento en % o USD según el tipo<input
            name="value"
            type="number"
            min="0.01"
            step="0.01"
            required
          /></label>
        <label>Desde<input name="start" type="date" required /></label>
        <label>Hasta<input name="end" type="date" required /></label>
        <label>Compra mínima sin IVA en USD<input
            name="minimum"
            type="number"
            min="0"
            step="0.01"
            value="0"
            required
          /></label>
        <label>Estado<select name="active">
            <option value="true">Activa</option>
            <option value="false">Inactiva</option>
          </select></label>
        <label>Límite total de usos, opcional<input
            name="maxUses"
            type="number"
            min="1"
            step="1"
          /></label>
        <label>Límite por cliente, opcional<input
            name="maxUsesPerCustomer"
            type="number"
            min="1"
            step="1"
          /></label>
      </BusinessForm>
      <BusinessForm
        @op="deactivate-promotion"
        @title="Desactivar un cupón"
        @button="Desactivar cupón"
        @onSubmit={{this.deactivate}}
      >
        <label>Código interno de promoción<input
            name="id"
            type="number"
            min="1"
            required
          /></label>
      </BusinessForm>
      <UxForm
        @op="promotion-products"
        @title="Productos elegibles de un cupón"
        @button="Guardar productos elegibles"
        @onSubmit={{this.eligible}}
      >
        <UxSelect
          @name="promotionId"
          @label="Promoción"
          @options={{this.choices}}
        />
        <label class="ux-field ux-wide">Productos<select
            name="productIds"
            multiple
            size="8"
          >
            {{#each this.products as |product|}}<option
                value={{product.id}}
              >{{product.name}}</option>{{/each}}
          </select><small>Selecciona productos con Ctrl o Cmd. Sin selección
            aplica a todos.</small></label>
      </UxForm>
      <UxPages
        @pagination={{@model.result.pagination}}
        @onPage={{@controller.goTo}}
      />
    </section>
  </template>
}
