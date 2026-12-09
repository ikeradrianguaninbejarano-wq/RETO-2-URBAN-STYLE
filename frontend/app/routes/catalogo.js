import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class CatalogoRoute extends Route {
  @service shop;

  model() {
    return this.shop.loadProducts();
  }
}
