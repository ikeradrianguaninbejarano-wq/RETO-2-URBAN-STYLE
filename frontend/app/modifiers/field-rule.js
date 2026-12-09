// Aplica una regla de utils/validation a un <input>:
// - En teléfono y cédula/RUC bloquea letras y símbolos mientras se escribe y limita la longitud.
// - Sustituye el mensaje genérico del navegador ("Utiliza un formato que coincida…")
//   por el mensaje propio en español mediante setCustomValidity.
// Uso: <input name="phone" {{fieldRule "phone"}} />  ·  <input name="name" {{fieldRule "company"}} />
import { modifier } from 'ember-modifier';
import {
  NUMERIC_RULES,
  messages,
  onlyDigits,
  validateField,
} from 'frontend/utils/validation';

export function ruleMessage(element, rule) {
  const value = element.value.trim();
  if (!value) return element.required ? messages.required : '';
  return validateField(rule, value);
}

export default modifier((element, [rule]) => {
  const max = NUMERIC_RULES[rule];
  if (max) {
    element.setAttribute('inputmode', 'numeric');
    element.setAttribute('maxlength', String(max));
    element.setAttribute(
      'autocomplete',
      element.getAttribute('autocomplete') || 'off',
    );
  }
  const refresh = () => element.setCustomValidity(ruleMessage(element, rule));
  const onInput = () => {
    if (max) {
      const clean = onlyDigits(element.value, max);
      if (clean !== element.value) element.value = clean;
    }
    refresh();
  };
  // Valores cargados por código (edición de proveedor, borradores) no disparan "input":
  // se revalida justo antes de que el navegador compruebe el formulario.
  const form = element.form;
  const beforeSubmit = (event) => {
    if (event.target.closest?.('button[type="submit"], button:not([type])'))
      refresh();
  };
  element.addEventListener('input', onInput);
  element.addEventListener('change', refresh);
  element.addEventListener('blur', refresh);
  form?.addEventListener('click', beforeSubmit, true);
  refresh();
  return () => {
    element.removeEventListener('input', onInput);
    element.removeEventListener('change', refresh);
    element.removeEventListener('blur', refresh);
    form?.removeEventListener('click', beforeSubmit, true);
  };
});
