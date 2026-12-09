import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import WorkspaceIcon from 'frontend/components/ui/workspace-icon';

// Cierra la sesión en la API y en el navegador, y lleva al inicio de sesión.
export default class LogoutButton extends Component {
  @service session;
  @service router;
  @service cart;
  @service feedback;
  @tracked busy = false;

  @action async logout() {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.session.logout();
      this.router.transitionTo('cliente.login');
    } catch {
      this.router.transitionTo('cliente.login', {
        queryParams: { logout: 'error' },
      });
    } finally {
      this.cart.reload();
      this.busy = false;
    }
  }

  <template>
    {{#if @staff}}
      <div class="staff-session"><button
          type="button"
          class="staff-sign-out"
          disabled={{this.busy}}
          {{on "click" this.logout}}
        ><WorkspaceIcon @name="logout" /><span>Cerrar sesión</span></button></div>
    {{else}}
      <button
        type="button"
        class="session-logout"
        disabled={{this.busy}}
        {{on "click" this.logout}}
      >Cerrar sesión</button>
    {{/if}}
  </template>
}
