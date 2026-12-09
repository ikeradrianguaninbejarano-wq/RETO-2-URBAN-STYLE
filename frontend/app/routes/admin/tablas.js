import AdminModuleRoute from 'frontend/routes/admin/module';

// Consulta de tablas: lectura de registros autorizados, sin modificar datos.
export default class AdminTablasRoute extends AdminModuleRoute {
  moduleId = 'tablas';

  model() {
    return { resources: this.workspace.metadata?.resources || [] };
  }
}
