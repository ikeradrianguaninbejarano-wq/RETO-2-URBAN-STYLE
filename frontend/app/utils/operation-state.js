import { accountKey, session } from './session';
import { readSession, writeSession, removeSession } from './storage';
import { localCode } from './local-code';

const tracked = new Set([
  'confirm',
  'purchase',
  'receive',
  'adjust',
  'return',
  'refund',
  'pay-purchase',
  'return-purchase',
  'reimburse-purchase',
  'restock',
]);
const keyFor = (operation, userId) =>
  accountKey('urban-operation-' + operation, userId);
export function pendingOperation(operation, userId = session()?.user.id) {
  if (!tracked.has(operation)) return null;
  const key = keyFor(operation, userId),
    pending = key && readSession(key);
  if (!pending) return null;
  if (
    pending.userId !== userId ||
    pending.operation !== operation ||
    !/^[a-f0-9]{48}$/.test(pending.key) ||
    JSON.stringify({ values: pending.values, lines: pending.lines }) !==
      pending.signature
  )
    throw new Error(
      'El reintento de esta operación está dañado. Consulta su estado antes de continuar.',
    );
  return pending;
}
export function beginOperation(operation, values, lines) {
  if (!tracked.has(operation)) return null;
  const userId = session()?.user.id;
  if (!userId) throw new Error('Inicia sesión antes de registrar operaciones.');
  const signature = JSON.stringify({ values, lines }),
    previous = pendingOperation(operation, userId);
  if (previous && previous.signature !== signature)
    throw new Error(
      'Hay una operación sin confirmar. Conserva los mismos datos y reintenta antes de registrar otra de este tipo.',
    );
  const pending = previous || {
    userId,
    operation,
    values,
    lines,
    signature,
    key: localCode(),
  };
  if (!writeSession(keyFor(operation, userId), pending))
    throw new Error(
      'Permite el almacenamiento de sesión para conservar el reintento.',
    );
  return pending;
}
export function finishOperation(pending, error = null) {
  if (!pending || (error && ![400, 403, 404, 409, 422].includes(error.status)))
    return;
  const key = keyFor(pending.operation, pending.userId),
    current = readSession(key);
  if (current?.key === pending.key) removeSession(key);
}
