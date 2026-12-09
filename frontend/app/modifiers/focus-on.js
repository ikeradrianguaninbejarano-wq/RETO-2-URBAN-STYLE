// Lleva el foco a un elemento cuando su condición pasa a ser verdadera
// (por ejemplo, el título de un paso). {{focusOn}} sin argumentos enfoca al mostrarse.
import { modifier } from 'ember-modifier';

const previous = new WeakMap();

export default modifier((element, positional) => {
  const always = positional.length === 0;
  const enabled = always || Boolean(positional[0]);
  const was = previous.get(element);
  previous.set(element, enabled);
  if (!enabled || (!always && was === undefined)) return;
  if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
  element.focus();
});
