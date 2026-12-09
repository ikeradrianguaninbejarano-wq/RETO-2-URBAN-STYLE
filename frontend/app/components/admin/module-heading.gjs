import Component from '@glimmer/component';
import { service } from '@ember/service';
import { modifier } from 'ember-modifier';

// Encabezado de un módulo del panel con la zona de avisos del módulo.
export default class ModuleHeading extends Component {
  @service workspace;

  focus = modifier((element, [notice]) => {
    if (notice) element.focus({ preventScroll: true });
  });

  <template>
    <div class="ux-heading">
      <div>
        <p class="eyebrow">URBAN STYLE / OPERACIONES</p>
        <h1>{{@title}}</h1>
        <p>{{@description}}</p>
      </div>
      {{yield}}
    </div>
    <div
      id="ux-local-feedback"
      role="status"
      aria-live="polite"
      tabindex="-1"
      class={{if
        this.workspace.notice
        (if this.workspace.notice.error "ux-notice ux-error" "ux-notice")
      }}
      {{this.focus this.workspace.notice}}
    >{{this.workspace.notice.message}}</div>
  </template>
}
