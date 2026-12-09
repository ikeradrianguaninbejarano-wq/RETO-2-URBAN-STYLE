import AdminModuleRoute from 'frontend/routes/admin/module';
import { orders } from 'frontend/utils/experience';
import { orderDetail } from 'frontend/utils/business';

// Pedidos y entregas: listado con filtros y detalle (?id=) para verificar, preparar,
// despachar, facturar y registrar devoluciones.
export default class AdminPedidosRoute extends AdminModuleRoute {
  moduleId = 'pedidos';

  async model(params) {
    if (/^\d+$/.test(String(params.id ?? '')))
      return { kind: 'detail', detail: await orderDetail(Number(params.id)) };
    return { kind: 'list', result: await orders(this.listQuery(params)) };
  }
}
