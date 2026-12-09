import AdminModuleRoute from 'frontend/routes/admin/module';

// Datos de la tienda: proveedores, categorías, marcas, tallas, colores y cuentas.
export default class AdminCatalogosRoute extends AdminModuleRoute {
  moduleId = 'catalogos';

  model() {
    return {};
  }
}
