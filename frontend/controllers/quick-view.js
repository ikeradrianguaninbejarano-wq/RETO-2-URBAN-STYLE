import { loadProducts } from '../models/catalog.js';
import { quickView } from '../views/product.js';
import { fail } from './ui.js';

export function initializeQuickView({ quick, show }) {
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-quick-view]');
    if (!button) return;
    try {
      const products = await loadProducts();
      const product = products.find(product => product.id === Number(button.dataset.quickView));
      if (!product) throw new Error('Esta prenda no está disponible.');
      document.getElementById('quick-content').innerHTML = quickView(product);
      show(quick, button);
    } catch (error) { fail(error); }
  });
}
