import Route from '@ember/routing/route';
import { service } from '@ember/service';

// Inicio: la colección completa se filtra en el navegador.
export default class IndexRoute extends Route {
  @service shop;

  model() {
    return this.shop.loadProducts();
  }
}
