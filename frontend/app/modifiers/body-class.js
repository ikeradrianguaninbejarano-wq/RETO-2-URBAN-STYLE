// Añade una clase al <body> mientras el elemento está en pantalla (p. ej. staff-page).
import { modifier } from 'ember-modifier';

export default modifier((element, [className, enabled = true]) => {
  if (!enabled) return;
  document.body.classList.add(className);
  return () => document.body.classList.remove(className);
});
