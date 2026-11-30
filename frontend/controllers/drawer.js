import { loadProducts } from '../models/catalog.js';
import { readCart, readCoupon } from '../models/storage.js';
import { priceCart, updateItem, removeItem } from '../models/cart.js';
import { quotePurchase, emptyTotals } from '../models/pricing.js';
import { drawerView } from '../views/cart.js';
import { save } from './cart-state.js';
import { feedback, fail } from './ui.js';

export function initializeDrawer({ drawer, quick, show }) {
  const content = document.getElementById('drawer-content');
  let products;
  let revision = 0;
  const render = async () => {
    const current = ++revision;
    if (!products || !drawer.open) return;
    const focused = document.activeElement;
    const focusId = focused?.closest('#drawer-content') ? focused.id : '';
    const step = focused?.dataset.drawerStep, index = focused?.dataset.index;
    const rows = priceCart(readCart(), products), coupon = readCoupon();
    content.setAttribute('aria-busy', 'true');
    content.innerHTML = drawerView(rows, { ...emptyTotals(), error: 'Calculando importes con la tienda…' }, coupon);
    let amounts;
    try { amounts = await quotePurchase(rows, coupon); }
    catch (error) { amounts = { ...emptyTotals(), error: error.message }; }
    if (current !== revision || !drawer.open) return;
    document.getElementById('drawer-title').textContent = `MI BOLSA (${rows.reduce((n, row) => n + row.quantity, 0)}).`;
    content.innerHTML = drawerView(rows, amounts, coupon);
    content.setAttribute('aria-busy', 'false');
    if (focusId) document.getElementById(focusId)?.focus();
    if (step) {
      const next = content.querySelector(`[data-drawer-step="${step}"][data-index="${index}"]:not(:disabled)`);
      (next || document.getElementById(`drawer-qty-${index}`))?.focus();
    }
  };
  const open = async (opener = document.activeElement) => {
    products = await loadProducts({ refresh: true });
    if (drawer.open) return;
    if (quick.open) { opener = quick.opener; quick.close(); }
    show(drawer, opener);
    render();
  };
  document.addEventListener('urban-item-added', () => { open().catch(fail); });
  window.addEventListener('urban-cart-changed', render);
  window.addEventListener('urban-pricing-changed', render);
  document.addEventListener('click', event => {
    const bag = event.target.closest('.bag-link');
    if (!bag || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    open(bag).catch(fail);
  });
  content.addEventListener('click', event => {
    if (event.target.closest('[data-quote-retry]')) { render(); return; }
    const button = event.target.closest('[data-drawer-step],[data-drawer-remove]');
    if (!button) return;
    try {
      const rows = readCart();
      if (button.hasAttribute('data-drawer-remove')) {
        save(removeItem(rows, Number(button.dataset.drawerRemove)));
        feedback('Prenda eliminada de la bolsa.');
        (content.querySelector('[data-drawer-quantity]') || drawer.querySelector('[data-close-dialog]')).focus();
      } else {
        const index = Number(button.dataset.index);
        if (!rows[index]) throw new Error('La prenda ya no está en la bolsa.');
        save(updateItem(rows, index, rows[index].quantity + Number(button.dataset.drawerStep), products));
        feedback('Cantidad actualizada.');
      }
    } catch (error) { fail(error); }
  });
  content.addEventListener('change', event => {
    const input = event.target.closest('[data-drawer-quantity]');
    if (!input) return;
    try {
      save(updateItem(readCart(), Number(input.dataset.drawerQuantity), Number(input.value), products));
      feedback('Cantidad actualizada.');
    } catch (error) { render(); fail(error); }
  });
}
