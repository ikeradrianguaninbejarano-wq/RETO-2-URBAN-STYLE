import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class CarritoRoute extends Route {
  @service shop;

  model() {
    return this.shop.loadProducts();
  }
}
