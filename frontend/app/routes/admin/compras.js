import AdminModuleRoute from 'frontend/routes/admin/module';
import { purchases, purchase, restocks } from 'frontend/utils/experience';
import { api } from 'frontend/utils/api';

// Compras a proveedores: crear, recibir mercadería, pagar, facturar, devolver y cancelar.
export default class AdminComprasRoute extends AdminModuleRoute {
  moduleId = 'compras';

  async model(params) {
    if (/^\d+$/.test(String(params.id ?? ''))) {
      const id = Number(params.id);
      const [detail, lots] = await Promise.all([
        purchase(id),
        api.get(`/gestion/experiencia/compras/${id}/lotes`),
      ]);
      return { kind: 'detail', detail, lots: lots.data };
    }
    const [result, requested] = await Promise.all([
      purchases({ page: Number(params.page) || 1, limit: 20 }),
      restocks(),
    ]);
    return { kind: 'list', result, restocks: requested };
  }
}
