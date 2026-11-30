import { initializeVariantSelection } from './variant-selection.js';
import { $, feedback } from './ui.js';
import { readCart, readCartState, CART_KEY, COUPON_KEY, isLocalStorageEvent } from '../models/storage.js';
import { navigation } from './navigation.js';
import { favoriteActions } from './favorites.js';
import { quickAdd } from './quick-add.js';
import { initializeExperience } from './experience.js';
import { initializeSessionControls } from './session-controls.js';
let initialized = false;
export function initializeCommon() {
  if (initialized) return;
  initialized = true;
  const status = $('#feedback');
  if (status && !status.textContent.trim()) status.replaceChildren();
  document.addEventListener('error', event => {
    const image = event.target;
    if (image?.tagName === 'IMG' && image.closest('.product-card,.gallery,.interactive-gallery,.cart-row,.drawer-item') && !image.src.endsWith('/product-placeholder.svg')) image.src = 'assets/img/product-placeholder.svg';
  }, true);
  initializeExperience();
  navigation();
  initializeSessionControls();
  favoriteActions();
  quickAdd();
  initializeVariantSelection();
  const count = () => {
    const units = readCart().reduce((n, r) => n + r.quantity, 0);
    const counter = $('#cart-count');
    if (!counter) return;
    counter.textContent = units;
    counter.setAttribute('aria-label', `${units} ${units === 1 ? 'unidad' : 'unidades'} en la bolsa`);
  };
  window.addEventListener('urban-cart-changed', count);
  count();
  if (readCartState().warning) feedback(readCartState().warning, true);
  window.addEventListener('storage', event => {
    if (!isLocalStorageEvent(event)) return;
    if (event.key === CART_KEY || event.key === null) window.dispatchEvent(new Event('urban-cart-changed'));
    if (event.key === COUPON_KEY || event.key === null) window.dispatchEvent(new Event('urban-pricing-changed'));
  });
}
