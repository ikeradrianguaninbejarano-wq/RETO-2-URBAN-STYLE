// Experiencia de compra compartida: bolsa lateral, vista rápida y ampliación de imágenes.
import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { loadProducts } from 'frontend/utils/catalog';

export default class ShopService extends Service {
  @service feedback;
  @tracked drawerOpen = false;
  @tracked quickProduct = null;
  @tracked zoom = null;
  @tracked products = null;

  async loadProducts({ refresh = false } = {}) {
    this.products = await loadProducts({ refresh });
    return this.products;
  }

  productById(id) {
    return this.products?.find((product) => product.id === Number(id));
  }

  openDrawer = async () => {
    try {
      await this.loadProducts({ refresh: true });
      this.quickProduct = null;
      this.drawerOpen = true;
    } catch (error) {
      this.feedback.fail(error);
    }
  };

  closeDrawer = () => {
    this.drawerOpen = false;
  };

  openQuickView = async (id) => {
    try {
      const products = await this.loadProducts();
      const product = products.find((row) => row.id === Number(id));
      if (!product) throw new Error('Esta prenda no está disponible.');
      this.quickProduct = product;
    } catch (error) {
      this.feedback.fail(error);
    }
  };

  closeQuickView = () => {
    this.quickProduct = null;
  };

  openZoom = (src, alt) => {
    this.zoom = { src, alt: alt + ', imagen ampliada' };
  };

  closeZoom = () => {
    this.zoom = null;
  };

  // Después de añadir una prenda se abre la bolsa lateral, como en la tienda original.
  itemAdded() {
    this.openDrawer();
  }
}
