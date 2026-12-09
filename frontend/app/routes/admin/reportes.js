import AdminModuleRoute from 'frontend/routes/admin/module';
import { reports } from 'frontend/utils/business';

// Reportes por secciones (ventas, facturas, movimientos, descuentos e inventario) en un rango de fechas.
export default class AdminReportesRoute extends AdminModuleRoute {
  moduleId = 'reportes';
  // Cambiar Desde/Hasta en la URL vuelve a pedir el reporte.
  queryParams = {
    from: { refreshModel: true },
    to: { refreshModel: true },
  };

  async model(params) {
    return { data: await reports({ from: params.from, to: params.to }) };
  }
}
