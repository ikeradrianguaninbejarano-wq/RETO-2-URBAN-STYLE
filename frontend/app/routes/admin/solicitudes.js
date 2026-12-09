import AdminModuleRoute from 'frontend/routes/admin/module';
import { requests } from 'frontend/utils/business';

// Consultas de clientes asignadas al área de cada perfil.
export default class AdminSolicitudesRoute extends AdminModuleRoute {
  moduleId = 'solicitudes';

  async model(params) {
    return { result: await requests(Number(params.page) || 1) };
  }
}
