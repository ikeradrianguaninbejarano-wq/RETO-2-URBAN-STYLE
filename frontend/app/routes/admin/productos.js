import AdminModuleRoute from 'frontend/routes/admin/module';
import { products } from 'frontend/utils/experience';
import { loadProduct } from 'frontend/utils/catalog';
import { api } from 'frontend/utils/api';

// Productos: ficha, precio, publicación, fotografías y variantes.
export default class AdminProductosRoute extends AdminModuleRoute {
  moduleId = 'productos';

  async model(params) {
    if (/^\d+$/.test(String(params.id ?? ''))) {
      const id = Number(params.id);
      const product = await api.get(`/gestion/experiencia/productos/${id}`);
      // La ficha pública solo existe cuando el producto está publicado.
      let publicProduct = null;
      try {
        publicProduct = await loadProduct(id);
      } catch (error) {
        if (error.status !== 404) throw error;
      }
      return { kind: 'detail', product, publicProduct };
    }
    const result = await products({
      page: Number(params.page) || 1,
      limit: 20,
      q: params.q,
      active: params.active || 'all',
    });
    return { kind: 'list', result };
  }
}
