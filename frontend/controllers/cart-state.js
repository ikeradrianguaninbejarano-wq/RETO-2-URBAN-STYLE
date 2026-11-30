import { writeCart } from '../models/storage.js';
// A successful write emits exactly one change. Subscribers render synchronously.
export function save(rows) {
  writeCart(rows);
  window.dispatchEvent(new Event('urban-cart-changed'));
}
