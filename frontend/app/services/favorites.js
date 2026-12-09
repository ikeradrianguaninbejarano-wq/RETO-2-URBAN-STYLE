// Prendas favoritas de la visita (por cuenta o invitado).
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { favorites, toggleFavorite } from 'frontend/utils/preferences';

export default class FavoritesService extends Service {
  @tracked ids = favorites();

  constructor() {
    super(...arguments);
    window.addEventListener('urban-session-changed', this.reload);
  }

  willDestroy() {
    super.willDestroy(...arguments);
    window.removeEventListener('urban-session-changed', this.reload);
  }

  reload = () => {
    this.ids = favorites();
  };

  has = (id) => this.ids.includes(id);

  // Devuelve true si la prenda quedó guardada.
  toggle(id) {
    const saved = toggleFavorite(id);
    this.reload();
    return saved;
  }
}
