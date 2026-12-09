import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { loadProduct } from 'frontend/utils/catalog';

// Ficha de producto y recomendaciones de la misma categoría.
export default class ProductoRoute extends Route {
  @service shop;

  async model({ id }) {
    const products = await this.shop.loadProducts();
    let product = null;
    try {
      product = await loadProduct(Number(id));
    } catch (error) {
      if (error.status !== 404) throw error;
    }
    const recommended = product
      ? products
          .filter((r) => r.id !== product.id)
          .sort(
            (a, b) =>
              Number(b.category === product.category) -
              Number(a.category === product.category),
          )
          .slice(0, 3)
      : [];
    return { product, recommended };
  }
}
