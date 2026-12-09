import Component from '@glimmer/component';
import { service } from '@ember/service';
import { modifier } from 'ember-modifier';

// Zona de mensajes de la página (#feedback). Los errores reciben el foco para leerse.
export default class FeedbackArea extends Component {
  @service feedback;

  focusError = modifier((element, [message, error]) => {
    if (message && error) element.focus();
  });

  <template>
    <div
      id="feedback"
      class={{if this.feedback.error "error"}}
      role="status"
      aria-live="polite"
      tabindex="-1"
      {{this.focusError this.feedback.message this.feedback.error}}
    >{{this.feedback.message}}</div>
  </template>
}
