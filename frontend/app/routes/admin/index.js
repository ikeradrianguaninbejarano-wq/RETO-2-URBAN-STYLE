import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { summary } from 'frontend/utils/experience';

// Mi espacio: pendientes del perfil y accesos a cada módulo.
export default class AdminIndexRoute extends Route {
  @service session;

  async model() {
    if (!this.session.isStaff) return null;
    return {
      user: this.session.user,
      workspace: this.session.workspace,
      data: await summary(),
    };
  }
}
