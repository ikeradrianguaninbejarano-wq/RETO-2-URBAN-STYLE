import { selectedVariant } from '../models/variant-selection.js';
import { loadProducts } from '../models/catalog.js';
import { readCart } from '../models/storage.js';
import { addItem } from '../models/cart.js';
import { save } from './cart-state.js';
import { feedback, fail } from './ui.js';
export function quickAdd() {
  document.addEventListener('submit', async (event) => {
    const form = event.target.closest('[data-quick-add]');
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const products = await loadProducts();
      const p = products.find((p) => p.id === Number(form.dataset.quickAdd));
      const variant = p && selectedVariant(p, form.elements.variant.value);
      save(addItem(readCart(), p, variant, 1));
      document.dispatchEvent(new Event("urban-item-added"));
      feedback(`${p.name}, talla ${variant.size}, añadida a la bolsa.`);
    } catch (error) { fail(error); }
    finally { button.disabled = !form.elements.variant.value; }
  });
}
