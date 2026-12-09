import AdminModuleRoute from 'frontend/routes/admin/module';
import { table } from 'frontend/utils/business';

// Promociones: cupones, vigencia, límites de uso y productos elegibles.
export default class AdminPromocionesRoute extends AdminModuleRoute {
  moduleId = 'promociones';

  async model(params) {
    return { result: await table('promociones', Number(params.page) || 1) };
  }
}
