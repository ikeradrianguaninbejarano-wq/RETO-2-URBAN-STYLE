// Abre un <dialog> nativo como modal y avisa al cerrarlo (Escape, botón × o clic fuera).
import { modifier } from 'ember-modifier';

export default modifier((dialog, [onClose]) => {
  const opener = document.activeElement;
  if (!dialog.open) dialog.showModal();
  document.documentElement.classList.add('dialog-open');
  const close = () => onClose?.();
  const outside = (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      close();
  };
  const cancel = (event) => {
    event.preventDefault();
    close();
  };
  dialog.addEventListener('click', outside);
  dialog.addEventListener('cancel', cancel);
  dialog.querySelector('[data-close-dialog]')?.focus();
  return () => {
    dialog.removeEventListener('click', outside);
    dialog.removeEventListener('cancel', cancel);
    if (
      ![...document.querySelectorAll('dialog[open]')].some(
        (other) => other !== dialog,
      )
    )
      document.documentElement.classList.remove('dialog-open');
    if (opener?.isConnected) opener.focus();
  };
});
