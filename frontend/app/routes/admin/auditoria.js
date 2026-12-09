import AdminModuleRoute from 'frontend/routes/admin/module';
import { audit } from 'frontend/utils/experience';

// Auditoría: historial de responsables y operaciones.
export default class AdminAuditoriaRoute extends AdminModuleRoute {
  moduleId = 'auditoria';

  async model(params) {
    return {
      // ?status= guarda el módulo y ?q= el responsable ("0" = cliente sin sesión).
      result: await audit({
        page: Number(params.page) || 1,
        limit: 25,
        module: params.status,
        personId: params.q,
        from: params.from,
        to: params.to,
      }),
    };
  }
}
