import { api } from './api';
import { accountKey } from './session';
import { readSession, writeSession, removeSession } from './storage';
import { localCode } from './local-code';
export const demoSettings = () => api.get('/pagos/demo');
export async function payDemo(code, instrument, details = {}) {
  const key = accountKey('urban-demo-' + code),
    stored = readSession(key);
  if (
    stored &&
    (stored.instrument !== instrument ||
      (stored.cardId ?? null) !== (details.cardId ?? null) ||
      (stored.transferReference ?? null) !==
        (details.transferReference ?? null))
  )
    throw new Error(
      'Hay un pago sin confirmar. Reintenta con la misma tarjeta de prueba.',
    );
  const pending = stored || {
    operationKey: localCode(),
    instrument,
    ...(details.cardId ? { cardId: details.cardId } : {}),
    ...(details.transferReference
      ? { transferReference: details.transferReference }
      : {}),
  };
  if (!writeSession(key, pending))
    throw new Error(
      'Permite guardar la referencia del pago antes de continuar.',
    );
  try {
    const result = await api.post(
      '/pedidos/' + encodeURIComponent(code) + '/pago-demo',
      {
        ...pending,
        ...(details.securityCode ? { securityCode: details.securityCode } : {}),
      },
    );
    removeSession(key);
    return result;
  } catch (error) {
    if ([400, 403, 404, 422].includes(error.status)) removeSession(key);
    throw error;
  }
}
