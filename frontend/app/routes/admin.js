import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { hasPermission } from 'frontend/utils/session';

// Panel del personal: exige sesión con permiso "panel" (excepto admin/login).
export default class AdminRoute extends Route {
  @service session;
  @service router;
  @service workspace;

  constructor() {
    super(...arguments);
    // Cambios sin guardar en un formulario del panel.
    this.router.on('routeWillChange', (transition) => {
      if (!this.workspace.dirty || transition.isAborted) return;
      if (!transition.from?.name?.startsWith('admin.')) return;
      if (
        window.confirm('Tienes cambios sin guardar. ¿Salir de esta pantalla?')
      )
        this.workspace.dirty = false;
      else transition.abort();
    });
  }

  beforeModel(transition) {
    if (transition.to.name === 'admin.login') return;
    const user = this.session.user;
    if (!user) {
      this.session.redirectToLogin(transition, transition.to.name);
      return;
    }
    if (!hasPermission(user, 'panel'))
      this.router.replaceWith('cliente.mi-cuenta');
  }

  // Las opciones del panel (proveedores, cuentas, variantes…) se cargan en cada módulo
  // con workspace.ensureOptions(), porque dependen del perfil que inició sesión.
  model() {
    return null;
  }
}
