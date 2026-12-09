import Controller from '@ember/controller';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';

// Filtros, página y registro abierto de un módulo del panel, guardados en la URL.
export default class AdminModuleController extends Controller {
  queryParams = [
    'q',
    'status',
    'delivery',
    'from',
    'to',
    'alert',
    'active',
    'role',
    'page',
    'id',
  ];
  @tracked q = '';
  @tracked status = '';
  @tracked delivery = '';
  @tracked from = '';
  @tracked to = '';
  @tracked alert = '';
  @tracked active = '';
  @tracked role = '';
  @tracked page = 1;
  @tracked id = null;

  get filters() {
    const { q, status, delivery, from, to, alert, active, role } = this;
    return { q, status, delivery, from, to, alert, active, role };
  }

  @action filter(values) {
    Object.assign(this, { ...values, page: 1, id: null });
  }

  @action reset() {
    Object.assign(this, {
      q: '',
      status: '',
      delivery: '',
      from: '',
      to: '',
      alert: '',
      active: '',
      role: '',
      page: 1,
      id: null,
    });
  }

  @action goTo(page) {
    this.page = page;
  }

  @action open(id) {
    this.id = id;
  }

  @action back() {
    this.id = null;
  }
}
