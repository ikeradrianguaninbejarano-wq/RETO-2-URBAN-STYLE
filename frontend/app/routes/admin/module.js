import Route from '@ember/routing/route';
import { service } from '@ember/service';

// Base de las rutas de módulos del panel: comprueba que el perfil pueda abrir el módulo
// y recarga los datos cuando cambian filtros, página o registro seleccionado (?id=).
export default class AdminModuleRoute extends Route {
  @service session;
  @service router;
  @service workspace;
  moduleId = '';

  queryParams = {
    q: { refreshModel: true },
    status: { refreshModel: true },
    delivery: { refreshModel: true },
    from: { refreshModel: true },
    to: { refreshModel: true },
    alert: { refreshModel: true },
    active: { refreshModel: true },
    role: { refreshModel: true },
    page: { refreshModel: true },
    id: { refreshModel: true },
  };

  async beforeModel(transition) {
    if (!this.session.isStaff) return;
    if (!this.session.canOpen(this.moduleId)) {
      transition.abort();
      this.router.replaceWith(
        this.session.workspace.tasks[0]?.route || 'admin.index',
      );
      return;
    }
    await this.workspace.ensureOptions();
  }

  get metadata() {
    return this.workspace.metadata;
  }

  // Consulta estándar del listado: filtros con valor, página y límite.
  listQuery(params, limit = 20) {
    const filters = {};
    for (const name of [
      'q',
      'status',
      'delivery',
      'from',
      'to',
      'alert',
      'active',
      'role',
    ])
      if (params[name]) filters[name] = params[name];
    return { ...filters, page: Number(params.page) || 1, limit };
  }

  resetController(controller, isExiting) {
    if (isExiting) this.workspace.clearNotice();
  }
}
