import AdminModuleRoute from 'frontend/routes/admin/module';
import { returns } from 'frontend/utils/experience';

// Devoluciones de clientes y reembolsos.
export default class AdminPosventaRoute extends AdminModuleRoute {
  moduleId = 'posventa';

  async model(params) {
    return {
      result: await returns({ page: Number(params.page) || 1, limit: 20 }),
    };
  }
}
