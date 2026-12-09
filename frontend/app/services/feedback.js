// Mensajes al usuario (zona #feedback y aviso flotante) y registro de errores.
import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { PAGES } from 'frontend/utils/routes';

const PROTECTED = [PAGES.checkout, PAGES.account, PAGES.order];

export default class FeedbackService extends Service {
  @service router;
  @service session;
  @tracked message = '';
  @tracked error = false;
  @tracked toast = false;
  // Mensaje dentro de un diálogo abierto (bolsa o vista rápida).
  @tracked overlay = '';
  #timer;
  #shownAt = 0;

  show(message, error = false) {
    this.message = message;
    this.error = error;
    this.overlay = message;
    this.toast = true;
    this.#shownAt = Date.now();
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => (this.toast = false), 4500);
    if (error) console.error('[Urban Style]', message);
  }

  // Al cambiar de página se limpia el mensaje anterior, salvo uno recién emitido.
  clearStale() {
    if (Date.now() - this.#shownAt > 1500) this.clear();
  }

  clear() {
    this.message = '';
    this.overlay = '';
    this.toast = false;
  }

  // Errores de la API: un 401 en una página privada lleva al login.
  fail = (error) => {
    const page = this.router.currentRouteName || '';
    const privatePage = PROTECTED.includes(page) || page.startsWith('admin.');
    if (error?.status === 401 && privatePage && page !== PAGES.staffLogin) {
      this.session.redirectToLogin(null, page);
      return;
    }
    if (error?.correlationId)
      console.error('[Urban Style]', error.correlationId, error);
    this.show(error?.message || 'No se pudo completar la operación.', true);
  };

  willDestroy() {
    super.willDestroy(...arguments);
    clearTimeout(this.#timer);
  }
}
