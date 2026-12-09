// Bolsa de compra y cupón. Los datos se guardan con utils/storage (sessionStorage con
// respaldo en localStorage) y este servicio los expone de forma reactiva.
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  readCartState,
  writeCart,
  readCoupon,
  writeCoupon,
  CART_KEY,
  COUPON_KEY,
  isLocalStorageEvent,
} from 'frontend/utils/storage';
import { addItem, updateItem, removeItem } from 'frontend/utils/cart';

export default class CartService extends Service {
  @tracked items = [];
  @tracked updatedAt = null;
  @tracked coupon = '';
  @tracked warning = '';
  // Aumenta cada vez que cambia la bolsa o el cupón: las vistas vuelven a cotizar.
  @tracked revision = 0;

  constructor() {
    super(...arguments);
    this.reload();
    window.addEventListener('storage', this.onStorage);
  }

  willDestroy() {
    super.willDestroy(...arguments);
    window.removeEventListener('storage', this.onStorage);
  }

  onStorage = (event) => {
    if (!isLocalStorageEvent(event)) return;
    if ([CART_KEY, COUPON_KEY, null].includes(event.key)) this.reload();
  };

  reload() {
    const state = readCartState();
    this.items = state.items;
    this.updatedAt = state.updatedAt;
    this.warning = state.warning || '';
    this.coupon = readCoupon();
    this.revision++;
  }

  get count() {
    return this.items.reduce((n, row) => n + row.quantity, 0);
  }

  get isEmpty() {
    return this.items.length === 0;
  }

  save(rows) {
    writeCart(rows);
    this.reload();
  }

  setCoupon(code) {
    writeCoupon(code);
    this.reload();
  }

  clear() {
    this.save([]);
  }

  add(product, variant, quantity = 1) {
    this.save(addItem(readCartState().items, product, variant, quantity));
  }

  update(index, quantity, products) {
    this.save(updateItem(readCartState().items, index, quantity, products));
  }

  remove(index) {
    this.save(removeItem(readCartState().items, index));
  }
}
