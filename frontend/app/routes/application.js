import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { PAGES } from 'frontend/utils/routes';

// El personal trabaja en su panel; desde la tienda solo puede abrir su perfil o el login.
const STAFF_PAGES_OUTSIDE_PANEL = [
  PAGES.account,
  PAGES.login,
  PAGES.staffLogin,
];

export default class ApplicationRoute extends Route {
  @service router;
  @service session;
  @service feedback;
  @service shop;

  constructor() {
    super(...arguments);
    this.router.on('routeWillChange', (transition) => {
      const target = transition.to?.name;
      if (!target || transition.isAborted) return;
      // Las pantallas intermedias "loading" y "error" no son páginas: si se redirigieran,
      // la espera de una página lenta (p. ej. Mi espacio) se volvería un ciclo infinito.
      if (/(^|\.|_)(loading|error)$/.test(target)) return;
      if (
        this.session.isStaff &&
        !target.startsWith('admin.') &&
        !STAFF_PAGES_OUTSIDE_PANEL.includes(target)
      ) {
        transition.abort();
        this.router.transitionTo(PAGES.adminHome);
      }
    });
    this.router.on('routeDidChange', () => {
      this.shop.closeDrawer();
      this.shop.closeQuickView();
      this.shop.closeZoom();
      this.feedback.clearStale();
      window.scrollTo?.(0, 0);
    });
  }

  beforeModel() {
    this.session.refresh();
  }
}
