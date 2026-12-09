import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class PedidoRoute extends Route {
  @service session;

  async beforeModel(transition) {
    this.user = await this.session.requireSession(transition, 'cliente.pedido');
  }

  model() {
    return { user: this.user };
  }
}
