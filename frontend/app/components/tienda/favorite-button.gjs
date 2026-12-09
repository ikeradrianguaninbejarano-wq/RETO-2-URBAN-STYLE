import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import Icon from 'frontend/components/ui/icon';

export default class FavoriteButton extends Component {
  @service favorites;
  @service feedback;
  @service session;
  @service router;

  get pressed() {
    return this.favorites.has(this.args.product.id) ? 'true' : 'false';
  }

  @action toggle() {
    // Sin sesión no se guarda nada: se invita a iniciar sesión y se vuelve al catálogo.
    if (!this.session.isAuthenticated) {
      this.feedback.show('Inicia sesión para guardar favoritos.', true);
      this.router.transitionTo('cliente.login', {
        queryParams: { return: 'catalogo' },
      });
      return;
    }
    try {
      const saved = this.favorites.toggle(this.args.product.id);
      this.feedback.show(
        saved
          ? 'Prenda guardada en favoritos.'
          : 'Prenda eliminada de favoritos.',
      );
    } catch (error) {
      this.feedback.fail(error);
    }
  }

  <template>
    <button
      class="icon-button favorite"
      type="button"
      aria-pressed={{this.pressed}}
      aria-label="Guardar {{@product.name}} en favoritos"
      {{on "click" this.toggle}}
    ><Icon @name="76c96" /></button>
  </template>
}
