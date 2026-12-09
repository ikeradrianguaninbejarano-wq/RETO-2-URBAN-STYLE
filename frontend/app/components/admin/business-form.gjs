import UxForm from 'frontend/components/ui/ux-form';
import { on } from '@ember/modifier';

// Formulario desplegable de los datos de la tienda (proveedores, catálogos, cupones…).
// Misma lógica que UxForm, con el diseño "business-card" original.
export default class BusinessForm extends UxForm {
  <template>
    <details class="business-card" open={{@open}}>
      <summary>{{@title}}</summary>
      <form
        class="business-form"
        data-operation={{@op}}
        {{this.restore}}
        {{on "submit" this.submit}}
        {{on "input" this.markDirty}}
        ...attributes
      >
        {{yield}}
        <button class="button" type="submit" disabled={{this.busy}}>{{if
            @button
            @button
            "Guardar"
          }}</button>
        <p
          class="form-result"
          role="status"
          aria-live="polite"
        >{{this.result}}</p>
      </form>
    </details>
  </template>
}
