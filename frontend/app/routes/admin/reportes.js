import AdminModuleRoute from 'frontend/routes/admin/module';
import { reports } from 'frontend/utils/business';

// Reportes: ventas, existencias y costos históricos.
export default class AdminReportesRoute extends AdminModuleRoute {
  moduleId = 'reportes';

  async model() {
    return { data: await reports() };
  }
}
