import AdminModuleRoute from 'frontend/routes/admin/module';
import { loadInvoices } from 'frontend/utils/invoices';

// Facturación: comprobantes de los pedidos confirmados.
export default class AdminFacturasRoute extends AdminModuleRoute {
  moduleId = 'facturas';

  async model(params) {
    return { result: await loadInvoices(Number(params.page) || 1) };
  }
}
