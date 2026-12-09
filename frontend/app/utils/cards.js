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
export function validateCardFields(values) {
  if (!/^[0-9]{3}$/.test(values.securityCode || ''))
    throw Error(
      'Completa el código de seguridad con exactamente tres dígitos antes de guardar la tarjeta.',
    );
  if (!/^[0-9]{16}$/.test(String(values.number)))
    throw Error('Introduce exactamente 16 dígitos, sin espacios ni letras.');
  if (
    !/^[\p{L} ]+$/u.test(String(values.holder).trim()) ||
    !String(values.holder).trim()
  )
    throw Error('El titular solo puede contener letras y espacios.');
  if (
    !/^[0-9]{1,2}$/.test(String(values.month)) ||
    Number(values.month) < 1 ||
    Number(values.month) > 12
  )
    throw Error('El mes debe ser del 1 al 12, de uno o dos dígitos.');
  if (!/^[0-9]{4}$/.test(String(values.year)))
    throw Error('El año debe contener exactamente cuatro dígitos.');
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
