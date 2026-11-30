import { validateField } from '../models/validation.js';
export function connectValidation(form) {
  const controls = [...form.elements].filter((el) => el.matches('input,textarea,select'));
  for (const field of controls) {
    if (!field.id) field.id = `${form.id}-${field.name}`;
    const error = document.createElement('p');
    error.id = `${field.id}-error`;
    error.className = 'field-error';
    error.setAttribute('aria-live', 'polite');
    error.setAttribute('aria-atomic', 'true');
    error.hidden = true;
    (field.closest('label.check') || field).insertAdjacentElement('afterend', error);
    const described = field.getAttribute('aria-describedby');
    field.setAttribute('aria-describedby', [described, error.id].filter(Boolean).join(' '));
    field.setAttribute('aria-invalid', 'false');
    const show = () => {
      const message = validateField(field.name, field.value, field.checked);
      field.setAttribute('aria-invalid', String(!!message));
      error.textContent = message;
      error.hidden = !message;
      return !message;
    };
    field.addEventListener('blur', show);
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') show();
    });
    field.addEventListener('change', show);
    field.validateAccessible = show;
  }
  return (names = null) => {
    const active = controls.filter(field => !field.disabled && (!Array.isArray(names) || names.includes(field.name)));
    const results = active.map((field) => field.validateAccessible());
    const invalid = active[results.indexOf(false)];
    if (invalid) invalid.focus();
    return !invalid;
  };
}

export function showApiErrors(form, error) {
  let first;
  for (const detail of error.detalles || []) {
    const field = form.elements.namedItem(detail.campo);
    if (!field?.setAttribute) continue;
    const box = document.getElementById(field.id + '-error');
    if (!box) continue;
    field.setAttribute('aria-invalid', 'true');
    box.textContent = detail.mensaje;
    box.hidden = false;
    first ||= field;
  }
  first?.focus();
}
