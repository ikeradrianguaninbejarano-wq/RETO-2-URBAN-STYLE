// Sesión JWT del cliente o del personal. Envuelve utils/session y utils/auth para que
// las plantillas se actualicen cuando la sesión cambia (login, logout, 401 de la API).
import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { session, hasPermission } from 'frontend/utils/session';
import { login, register, logout, currentUser } from 'frontend/utils/auth';
import { rememberCheckout } from 'frontend/utils/checkout-continuation';
import { readCart } from 'frontend/utils/storage';
import {
  PAGES,
  safeReturnPage,
  isAdminPage,
  loginRouteFor,
} from 'frontend/utils/routes';
import { workspaceFor, allowedModule } from 'frontend/utils/menu';

export default class SessionService extends Service {
  @service router;
  @tracked current = session();

  constructor() {
    super(...arguments);
    window.addEventListener('urban-session-changed', this.refresh);
    window.addEventListener('storage', this.refresh);
  }

  willDestroy() {
    super.willDestroy(...arguments);
    window.removeEventListener('urban-session-changed', this.refresh);
    window.removeEventListener('storage', this.refresh);
  }

  // Solo se actualiza si la sesión cambió: así no se vuelve a dibujar ni a
  // reevaluar la navegación por un objeto nuevo con los mismos datos.
  refresh = () => {
    const next = session();
    if (JSON.stringify(next) !== JSON.stringify(this.current))
      this.current = next;
  };

  get user() {
    return this.current?.user ?? null;
  }

  get isAuthenticated() {
    return Boolean(this.user);
  }

  get isStaff() {
    return hasPermission(this.user, 'panel');
  }

  get isCustomer() {
    return Boolean(this.user?.roles.includes('user'));
  }

  get workspace() {
    return this.user && this.isStaff ? workspaceFor(this.user) : null;
  }

  can = (permission) => hasPermission(this.user, permission);

  canOpen = (moduleId) =>
    Boolean(this.user) && allowedModule(this.user, moduleId);

  async login(data) {
    const user = await login(data);
    this.refresh();
    return user;
  }

  register(data) {
    return register(data);
  }

  async logout() {
    try {
      await logout();
    } finally {
      this.refresh();
    }
  }

  // Ruta protegida: sin sesión se conserva la compra y se envía al login.
  async requireSession(transition, returnTo) {
    if (!session()) {
      this.redirectToLogin(transition, returnTo);
      return null;
    }
    try {
      const user = await currentUser();
      this.refresh();
      return user;
    } catch (error) {
      if (error.status === 401) {
        this.redirectToLogin(transition, returnTo);
        return null;
      }
      throw error;
    }
  }

  redirectToLogin(transition, returnTo) {
    if (returnTo === PAGES.checkout) rememberCheckout();
    transition?.abort();
    this.router.transitionTo(loginRouteFor(returnTo), {
      queryParams: { return: returnTo },
    });
  }

  // Destino después de iniciar sesión: el personal va a su panel y el cliente, a su compra.
  destinationAfterLogin(user, requested) {
    const page = safeReturnPage(requested);
    if (hasPermission(user, 'panel')) {
      return page && (isAdminPage(page) || page === PAGES.account)
        ? page
        : PAGES.adminHome;
    }
    if (page === PAGES.checkout || page === PAGES.order) return page;
    return readCart().length ? PAGES.checkout : PAGES.catalog;
  }
}
