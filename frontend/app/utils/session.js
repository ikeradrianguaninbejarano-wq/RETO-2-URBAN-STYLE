import { readSession, writeSession, removeSession } from './storage';
const key = 'urban-auth';
export const ROLE_PERMISSIONS = Object.freeze({
  admin: Object.freeze(['panel', 'users', 'products', 'orders', 'inventory']),
  gestor_pedidos: Object.freeze(['panel', 'orders']),
  inventario: Object.freeze(['panel', 'inventory']),
  user: Object.freeze([]),
});
export function validRoleSet(roles) {
  return (
    Array.isArray(roles) &&
    roles.length > 0 &&
    new Set(roles).size === roles.length &&
    !roles.some((role) => !Object.hasOwn(ROLE_PERMISSIONS, role)) &&
    !(roles.includes('user') && roles.length > 1)
  );
}
export function hasPermission(user, permission) {
  if (!validRoleSet(user?.roles)) return false;
  return user.roles.some((role) => ROLE_PERMISSIONS[role].includes(permission));
}
// Avisa a la aplicación (servicio session) que la sesión cambió.
const changed = () =>
  globalThis.dispatchEvent?.(new Event('urban-session-changed'));
export function clearAuth() {
  removeSession(key);
  changed();
}
export function session() {
  const value = readSession(key);
  if (
    !value ||
    typeof value.token !== 'string' ||
    !value.token ||
    !Number.isSafeInteger(value.user?.id) ||
    value.user.id < 1 ||
    !validRoleSet(value.user.roles) ||
    !Number.isFinite(value.expiresAt) ||
    Date.now() >= value.expiresAt
  ) {
    if (value) clearAuth();
    return null;
  }
  return value;
}
// Private purchase state belongs to an account, and survives that account's logout.
export function accountKey(name, userId = session()?.user.id) {
  if (!Number.isSafeInteger(userId) || userId < 1) return null;
  return `${name}:${userId}`;
}
export const authToken = () => session()?.token ?? '';
export function refreshSessionUser(user) {
  const saved = session();
  if (!saved || saved.user.id !== user.id || !validRoleSet(user.roles)) return;
  // Solo se avisa si los datos de la cuenta cambiaron de verdad.
  if (JSON.stringify(saved.user) === JSON.stringify(user)) return;
  writeSession(key, { ...saved, user });
  changed();
}
export function storeAuth(data) {
  if (
    typeof data?.token !== 'string' ||
    !data.token ||
    !Number.isSafeInteger(data?.usuario?.id) ||
    data.usuario.id < 1 ||
    !validRoleSet(data.usuario.roles) ||
    !Number.isFinite(data.expiresIn) ||
    data.expiresIn <= 0
  )
    throw new Error('El servidor devolvió una sesión incompleta.');
  if (session()?.user.id !== data.usuario.id) clearAuth();
  if (
    !writeSession(key, {
      token: data.token,
      user: data.usuario,
      expiresAt: Date.now() + data.expiresIn * 1000,
    })
  )
    throw new Error('Permite el almacenamiento de sesión para iniciar sesión.');
  changed();
  return data.usuario;
}
