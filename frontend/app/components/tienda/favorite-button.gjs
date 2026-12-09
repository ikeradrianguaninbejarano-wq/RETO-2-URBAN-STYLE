import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import Icon from 'frontend/components/ui/icon';

export default class FavoriteButton extends Component {
  @service favorites;
  @service feedback;

  get pressed() {
    return this.favorites.has(this.args.product.id) ? 'true' : 'false';
  }

  @action toggle() {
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
