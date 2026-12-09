import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { hasPermission } from 'frontend/utils/session';

export default class MiCuentaRoute extends Route {
  @service session;

  queryParams = { vista: { refreshModel: true } };

  async beforeModel(transition) {
    this.user = await this.session.requireSession(
      transition,
      'cliente.mi-cuenta',
    );
  }

  model({ vista }) {
    const tabs = ['pedidos', 'facturas', 'tarjetas', 'consultas', 'perfil'];
    return {
      user: this.user,
      staff: hasPermission(this.user, 'panel'),
      tab: tabs.includes(vista) ? vista : 'pedidos',
    };
  }
}
