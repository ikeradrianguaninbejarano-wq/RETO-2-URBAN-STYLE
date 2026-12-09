import { api } from './api';
import { session } from './session';
export const loadCards = () => api.get('/mi-cuenta/tarjetas');
export const saveCard = (data) => api.post('/mi-cuenta/tarjetas', data);
export const removeCard = (id) => api.delete('/mi-cuenta/tarjetas/' + id);
export function assertCardSession(owner) {
  const current = session();
  if (!current)
    throw Object.assign(
      Error(
        'Tu sesión venció. Inicia sesión de nuevo para guardar o utilizar tu tarjeta.',
      ),
      { status: 401 },
    );
  if (current.user.id !== owner)
    throw Object.assign(
      Error(
        'Hay otra cuenta abierta. Vuelve a entrar con la cuenta con la que empezaste esta compra.',
      ),
      { status: 409 },
    );
}
// Reglas de la tarjeta de demostración (iguales a server/utils/demo-card.js).
const LETTER = 'A-Za-zÀ-ÖØ-öø-ÿ';
const HOLDER = new RegExp(`^(?=.{3,80}$)[${LETTER}]+(?:[ '’-][${LETTER}]+)*$`);

export const digitsOnly = (value, max) =>
  String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, max);
// 1234567890123456 -> "1234 5678 9012 3456" (solo para mostrar).
export const groupCardNumber = (digits) =>
  digitsOnly(digits, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
// Quita números y símbolos del titular mientras se escribe.
export const holderChars = (value) =>
  String(value ?? '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿ '’-]/g, '');

export function luhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return digits.length > 0 && sum % 10 === 0;
}

// Años del selector: desde el actual hasta el actual + 10.
export const expiryYears = (now = new Date()) =>
  Array.from({ length: 11 }, (_, i) => now.getFullYear() + i);

// Errores por campo ('' = válido). Los campos vacíos solo se señalan con `complete`.
export function cardErrors(
  values,
  { now = new Date(), complete = false } = {},
) {
  const number = digitsOnly(values.number, 99);
  const holder = String(values.holder ?? '').trim();
  const month = Number(values.month),
    year = Number(values.year);
  const errors = { number: '', holder: '', expiry: '', securityCode: '' };
  if (number || complete)
    errors.number =
      number.length !== 16
        ? 'El número de tarjeta debe tener 16 dígitos.'
        : luhn(number)
          ? ''
          : 'Número de tarjeta no válido';
  if (holder || complete)
    errors.holder = HOLDER.test(holder)
      ? ''
      : 'El titular debe tener de 3 a 80 letras; admite espacios, guion y apóstrofo.';
  if (values.month || values.year || complete) {
    if (!(month >= 1 && month <= 12) || !Number.isInteger(year))
      errors.expiry = 'Elige el mes y el año de vencimiento.';
    else if (
      year < now.getFullYear() ||
      (year === now.getFullYear() && month < now.getMonth() + 1)
    )
      errors.expiry = 'La tarjeta está vencida';
  }
  const code = String(values.securityCode ?? '');
  if (code || complete)
    errors.securityCode = /^[0-9]{3}$/.test(code)
      ? ''
      : 'El código de seguridad debe tener exactamente 3 dígitos.';
  return errors;
}

export function validateCardFields(values, now = new Date()) {
  const message = Object.values(
    cardErrors(values, { now, complete: true }),
  ).find(Boolean);
  if (message) throw Error(message);
}
export function paymentDetails(form, method) {
  if (method === 'TRANSFERENCIA') {
    const reference = form.elements.transferReference?.value.trim();
    if (!/^[A-Za-z0-9-]{6,40}$/.test(reference || ''))
      throw Error(
        'Escribe la referencia del comprobante de transferencia: de 6 a 40 letras, números o guiones.',
      );
    if (!form.elements.transferAcknowledged?.checked)
      throw Error('Confirma que realizaste la transferencia para continuar.');
    return { transferReference: reference };
  }
  const cardId = Number(form.elements.cardId?.value),
    securityCode = form.elements.cardSecurityCode?.value;
  if (!Number.isSafeInteger(cardId) || cardId < 1)
    throw Error('Añade y selecciona una tarjeta de tu cuenta antes de pagar.');
  if (!/^[0-9]{3}$/.test(securityCode || ''))
    throw Error(
      'El código de seguridad debe contener exactamente tres dígitos.',
    );
  return { cardId, securityCode };
}
