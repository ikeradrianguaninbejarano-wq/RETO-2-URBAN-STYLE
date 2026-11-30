import { initializeDialogs } from './dialogs.js';
import { initializeDrawer } from './drawer.js';
import { initializeGallery } from './gallery.js';
import { initializeQuickView } from './quick-view.js';
import { initializeCoupon } from './coupon.js';

export function initializeExperience() {
  const dialogs = initializeDialogs();
  initializeDrawer(dialogs);
  initializeGallery(dialogs);
  initializeQuickView(dialogs);
  initializeCoupon(dialogs);
  let toastTimer;
  window.addEventListener('urban-feedback', event => {
    const toast = document.getElementById('shop-toast');
    toast.textContent = event.detail.message;
    toast.classList.toggle('is-error', event.detail.error);
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 4500);
  });
}
