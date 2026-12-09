import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { loadProducts } from 'frontend/utils/catalog';
import { paymentMethods } from 'frontend/utils/checkout';

// Ruta protegida: sin sesión se guarda la bolsa y se envía al login.
export default class CheckoutRoute extends Route {
  @service session;

  async beforeModel(transition) {
    this.user = await this.session.requireSession(
      transition,
      'cliente.checkout',
    );
  }

  async model() {
    if (!this.user) return null;
    const [products, methods] = await Promise.all([
      loadProducts({ refresh: true }),
      paymentMethods(),
    ]);
    return { user: this.user, products, methods };
  }
}
