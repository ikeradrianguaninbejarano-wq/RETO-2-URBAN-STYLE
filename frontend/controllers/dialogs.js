import { dialogsView } from '../views/dialogs.js';

export function initializeDialogs() {
  document.body.insertAdjacentHTML('beforeend', dialogsView());
  const dialogs = [...document.querySelectorAll('.shop-dialog')];
  const unlock = () => document.documentElement.classList.toggle('dialog-open', dialogs.some(dialog => dialog.open));
  const show = (dialog, opener = document.activeElement) => {
    if (dialog.open) return;
    dialog.opener = opener;
    dialog.querySelector('.overlay-feedback')?.replaceChildren();
    dialog.showModal();
    unlock();
    dialog.querySelector('[data-close-dialog]').focus();
  };
  for (const dialog of dialogs) {
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const controls = [...dialog.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')]
        .filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length > 0);
      const first = controls[0], last = controls.at(-1);
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    dialog.addEventListener('close', () => {
      unlock();
      // Zoom can be stacked over quick view. Return to its trigger in that dialog.
      if (dialog.opener?.isConnected && !dialog.opener.closest('dialog:not([open])')) dialog.opener.focus();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  }
  document.addEventListener('click', event => {
    event.target.closest('[data-close-dialog]')?.closest('dialog').close();
  });
  return { show, drawer: document.getElementById('cart-drawer'), quick: document.getElementById('quick-view'), zoom: document.getElementById('image-zoom') };
}
