import { demoSettings } from './demo-payment';
import { api } from './api';
export async function paymentMethods() {
  const methods = await api.get('/metodos-pago');
  if (
    !Array.isArray(methods) ||
    methods.some(
      (row) =>
        !Number.isSafeInteger(row.codMetodoPago) ||
        row.codMetodoPago < 1 ||
        typeof row.nombre !== 'string',
    )
  )
    throw new Error('No se pudieron consultar los métodos de pago.');
  const settings = await demoSettings();
  return methods.filter((row) =>
    ['TRANSFERENCIA', ...(settings.enabled ? ['TARJETA'] : [])].includes(
      row.nombre,
    ),
  );
}
export function paymentLabel(method) {
  return method?.nombre === 'TRANSFERENCIA' || method?.name === 'TRANSFERENCIA'
    ? 'Transferencia bancaria'
    : method?.nombre === 'EFECTIVO' || method?.name === 'EFECTIVO'
      ? 'Efectivo (pedido histórico)'
      : method?.nombre === 'TARJETA' || method?.name === 'TARJETA'
        ? 'Tarjeta'
        : 'Pendiente de elegir';
}
