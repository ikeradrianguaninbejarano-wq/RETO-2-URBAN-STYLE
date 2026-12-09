// Motor común del panel del personal: catálogos de apoyo (opciones), avisos del módulo,
// operaciones con reintento seguro, exportación CSV e impresión de tablas.
import Service, { service } from '@ember/service';
import { getOwner } from '@ember/owner';
import { tracked } from '@glimmer/tracking';
import * as business from 'frontend/utils/business';
import {
  beginOperation,
  finishOperation,
  pendingOperation,
} from 'frontend/utils/operation-state';
import { csv } from 'frontend/utils/business-data';
import { session } from 'frontend/utils/session';

export default class WorkspaceService extends Service {
  @service session;
  @service router;
  @tracked metadata = null;
  @tracked notice = null;
  @tracked dirty = false;

  constructor() {
    super(...arguments);
    // Las opciones dependen del perfil: se vuelven a pedir si cambia la sesión.
    window.addEventListener('urban-session-changed', this.forget);
  }

  willDestroy() {
    super.willDestroy(...arguments);
    window.removeEventListener('urban-session-changed', this.forget);
  }

  forget = () => {
    this.metadata = null;
    this.dirty = false;
  };

  // Las opciones del panel se piden una sola vez aunque varias rutas las necesiten a la vez.
  #optionsRequest = null;

  async ensureOptions() {
    return this.metadata || this.#optionsRequest || this.refreshOptions();
  }

  async refreshOptions() {
    this.#optionsRequest ??= business
      .options()
      .then((metadata) => (this.metadata = metadata))
      .finally(() => (this.#optionsRequest = null));
    return this.#optionsRequest;
  }

  notify(message, error = false) {
    this.notice = { message, error };
  }

  clearNotice() {
    this.notice = null;
  }

  // Ejecuta una operación del panel. Las operaciones con dinero o stock guardan una clave
  // de reintento (operation-state) para no duplicarse si la respuesta se pierde.
  async perform(op, values, lines, run) {
    if (session()?.user.id !== this.session.user?.id)
      throw new Error(
        'La cuenta cambió. Recarga antes de registrar operaciones.',
      );
    let pending = null;
    try {
      pending = beginOperation(op, values, lines);
      const result = await run(pending?.key);
      if (result?.cancelled) return result;
      finishOperation(pending);
      this.dirty = false;
      return result;
    } catch (error) {
      finishOperation(pending, error);
      if (error.status === undefined) finishOperation(pending, { status: 400 });
      const details = error.detalles?.length
        ? ' ' + error.detalles.map((x) => x.mensaje).join(' · ')
        : '';
      throw Object.assign(new Error(error.message + details), {
        status: error.status,
      });
    }
  }

  pending(op) {
    try {
      return pendingOperation(op, this.session.user?.id);
    } catch {
      return null;
    }
  }

  // Vuelve a pedir los datos de la pantalla actual (solo su ruta, no las rutas padre).
  refreshCurrent() {
    const name = this.router.currentRouteName;
    return getOwner(this).lookup(`route:${name}`)?.refresh();
  }

  // Vuelve a cargar el módulo actual después de una operación.
  async reload(message) {
    await this.refreshOptions();
    await this.refreshCurrent();
    if (message) this.notify(message);
  }

  downloadCsv(rows, name) {
    const blob = new Blob([csv(rows)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `urban-${name}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}
