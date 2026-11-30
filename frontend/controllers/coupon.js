import { writeCoupon, readCart } from '../models/storage.js';
import { validateCoupon, quotePurchase } from '../models/pricing.js';
import { feedback, fail } from './ui.js';

export function initializeCoupon({ drawer }) {
  const focusInput = () => (drawer.open ? drawer.querySelector('[name=coupon]') : document.getElementById('bag-coupon'))?.focus();
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-remove-coupon]')) return;
    try {
      writeCoupon('');
      window.dispatchEvent(new Event('urban-pricing-changed'));
      feedback('Cupón eliminado. El total y el envío se han actualizado.');
      focusInput();
    } catch (error) { fail(error); }
  });
  document.addEventListener('submit', async event => {
    const form = event.target.closest('[data-coupon-form]');
    if (!form) return;
    event.preventDefault();
    const input = form.elements.coupon, errorBox = form.querySelector('.field-error');
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const code = validateCoupon(input.value);
      const items = readCart();
      if (!items.length) throw new Error('Agrega una prenda antes de aplicar el cupón.');
      await quotePurchase(items, code);
      writeCoupon(code);
      window.dispatchEvent(new Event('urban-pricing-changed'));
      feedback('Cupón validado por la tienda. Los importes se actualizarán.');
      focusInput();
    } catch (error) {
      input.setAttribute('aria-invalid', 'true');
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      input.focus();
    } finally { button.disabled = false; }
  });
}
