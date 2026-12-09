import AdminModuleRoute from 'frontend/routes/admin/module';
import { audit } from 'frontend/utils/experience';

// Auditoría: historial de responsables y operaciones.
export default class AdminAuditoriaRoute extends AdminModuleRoute {
  moduleId = 'auditoria';

  async model(params) {
    return {
      result: await audit({ page: Number(params.page) || 1, limit: 25 }),
    };
  }
}
