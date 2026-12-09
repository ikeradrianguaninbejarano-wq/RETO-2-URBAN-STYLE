import { api, ApiError } from './api';
import { localCode } from './local-code';
import { readSession, writeSession, removeSession } from './storage';
import { orderItems } from './pricing';
import { session, accountKey } from './session';
const KEY = 'urban-api-pending-order';
// `payment` lleva los datos del pago de demostración (tarjeta + CVV o referencia de
// transferencia). El servidor confirma pedido y pago en la misma transacción.
// El CVV se envía solo en la petición: nunca se guarda en sessionStorage.
export async function saveOrder(items, coupon, customer, payment = {}) {
  const userId = session()?.user.id;
  if (!userId)
    throw new ApiError(401, 'Inicia sesión para continuar la compra.');
  const key = accountKey(KEY, userId);
  const body = {
    ...customer,
    items: orderItems(items),
    coupon: String(coupon || '')
      .trim()
      .toUpperCase(),
  };
  const { securityCode, ...storedPayment } = payment;
  const signature = JSON.stringify({ ...body, ...storedPayment });
  const previous = readSession(key);
  if (previous && previous.signature !== signature)
    throw new Error(
      'Hay un envío anterior sin confirmar. Reintenta con los mismos datos o consulta el código del pedido antes de crear otro.',
    );
  const pending = previous || { userId, signature, token: localCode() };
  if (pending.userId !== userId || !/^[a-f0-9]{48}$/.test(pending.token))
    throw new Error(
      'El reintento guardado no corresponde a esta cuenta o está dañado. Consulta tus pedidos antes de continuar.',
    );
  if (!writeSession(key, pending))
    throw new Error(
      'Permite sessionStorage para conservar el código de reintento antes de enviar el pedido.',
    );
  try {
    const result = await api.post('/pedidos', {
      ...body,
      ...storedPayment,
      ...(securityCode ? { securityCode } : {}),
      token: pending.token,
    });
    if (
      result?.token !== pending.token ||
      !Array.isArray(result.items) ||
      !Number.isSafeInteger(result.total) ||
      typeof result.status !== 'string'
    ) {
      throw new ApiError(
        502,
        'La respuesta del pedido está incompleta. Conserva el código y consulta antes de volver a enviarlo.',
      );
    }
    if (!writeSession(accountKey('urban-order-token', userId), result.token))
      throw new ApiError(
        0,
        'El pedido fue aceptado, pero no se pudo guardar el código en esta sesión. Conserva el código mostrado y consulta antes de iniciar otro pedido.',
      );
    removeSession(key);
    return result;
  } catch (error) {
    if ([400, 403, 404, 409, 422].includes(error.status)) removeSession(key);
    throw error;
  }
}
export function pendingOrderCode(userId = session()?.user.id) {
  const key = accountKey(KEY, userId),
    pending = key && readSession(key);
  return pending &&
    pending.userId === userId &&
    /^[a-f0-9]{48}$/.test(pending.token)
    ? pending.token
    : '';
}
export function findOrder(code) {
  if (!/^[a-f0-9]{48}$/.test(code))
    throw new Error('El código debe contener 48 caracteres, entre 0–9 y a–f.');
  return api.get('/pedidos/' + encodeURIComponent(code));
}
export function cancelOrder(code) {
  if (!/^[a-f0-9]{48}$/.test(code))
    throw new Error('El código de pedido no es válido.');
  return api.post('/pedidos/' + encodeURIComponent(code) + '/cancelar', {});
}
