import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';

// Tarjeta con formulario del panel/cuenta. @onSubmit(datos, form) puede devolver un mensaje.
// Muestra "Guardando…", el resultado o el error. Si una operación quedó sin respuesta,
// recupera sus datos para reintentarla sin duplicarla.
export default class UxForm extends Component {
  @service workspace;
  @tracked busy = false;
  @tracked result = '';

  restore = modifier((form) => {
    if (!this.args.op) return;
    const pending = this.workspace.pending(this.args.op);
    if (!pending) return;
    const sameRecord =
      !pending.values.id ||
      !form.elements.id ||
      String(form.elements.id.value) === String(pending.values.id);
    if (!sameRecord) return;
    for (const [name, value] of Object.entries(pending.values)) {
      const field = form.elements.namedItem(name);
      if (field && field.type !== 'file' && field.type !== 'hidden')
        field.value = value;
    }
    this.args.onRestore?.(form, pending);
    Promise.resolve().then(
      () =>
        (this.result =
          'Recuperamos una operación sin respuesta confirmada. Reintenta con estos mismos datos para consultar su resultado sin duplicarla.'),
    );
  });

  @action markDirty() {
    if (this.args.trackChanges !== false) this.workspace.dirty = true;
  }

  @action async submit(event) {
    event.preventDefault();
    const form = event.target;
    if (!form.reportValidity() || this.busy) return;
    this.busy = true;
    this.result = 'Guardando…';
    try {
      const data = Object.fromEntries(new FormData(form));
      const message = await this.args.onSubmit(data, form);
      if (this.isDestroying || this.isDestroyed) return;
      this.workspace.dirty = false;
      this.result = typeof message === 'string' ? message : '';
      if (this.args.reset) form.reset();
    } catch (error) {
      if (!this.isDestroyed) this.result = error.message;
    } finally {
      if (!this.isDestroyed) this.busy = false;
    }
  }

  <template>
    <section class="ux-card {{@class}}">
      {{#if @title}}<h2>{{@title}}</h2>{{/if}}
      <form
        class="ux-form"
        data-ux-op={{@op}}
        {{this.restore}}
        {{on "submit" this.submit}}
        {{on "input" this.markDirty}}
        ...attributes
      >
        {{yield}}
        <div class="ux-wide ux-form-actions d-print-none">
          <button
            class="button"
            type="submit"
            disabled={{if @disabled true this.busy}}
          >{{if @button @button "Guardar"}}</button>
          <p
            class="ux-result"
            role="status"
            aria-live="polite"
          >{{this.result}}</p>
        </div>
      </form>
    </section>
  </template>
}
