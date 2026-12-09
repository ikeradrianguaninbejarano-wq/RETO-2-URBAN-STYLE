import Route from '@ember/routing/route';
import { service } from '@ember/service';

// Inicio: la colección completa se filtra en el navegador.
export default class IndexRoute extends Route {
  @service shop;
  @service feedback;

  // Si la API limita las solicitudes (429) la página se muestra igualmente, sin productos
  // y con un aviso amable, en lugar de la pantalla de error.
  async model() {
    try {
      return await this.shop.loadProducts();
    } catch (error) {
      if (error.status !== 429) throw error;
      Promise.resolve().then(() =>
        this.feedback.show(
          'Hay muchas visitas en este momento y no pudimos cargar las prendas. Espera unos segundos y recarga la página.',
          true,
        ),
      );
      return [];
    }
  }
}
