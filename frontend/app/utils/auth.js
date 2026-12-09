import { clearFavorites } from './preferences';
import { writeCart, writeCoupon } from './storage';
import { api, ApiError } from './api';
import {
  rememberCheckout,
  resumeCheckout,
  discardCheckout,
} from './checkout-continuation';
import {
  storeAuth,
  clearAuth,
  session,
  validRoleSet,
  refreshSessionUser,
  hasPermission,
} from './session';
export const login = async (data) => {
  rememberCheckout();
  const result = await api.post('/auth/login', data);
  clearFavorites(result.usuario?.id);
  const user = storeAuth(result);
  if (hasPermission(user, 'panel')) discardCheckout();
  else resumeCheckout();
  return user;
};
export const register = async (data) => {
  rememberCheckout();
  const result = await api.post('/auth/register', data);
  if (!Number.isSafeInteger(result?.usuario?.id))
    throw new ApiError(502, 'La respuesta de registro está incompleta.');
  clearAuth();
  return result.usuario;
};
export async function currentUser() {
  const user = (await api.get('/auth/me'))?.usuario;
  if (
    !user ||
    !Number.isSafeInteger(user.id) ||
    typeof user.email !== 'string' ||
    typeof user.name !== 'string' ||
    !validRoleSet(user.roles)
  ) {
    throw new ApiError(
      502,
      'El servidor devolvió una identidad o funciones no válidas.',
    );
  }
  const saved = session()?.user;
  if (saved && saved.id !== user.id) {
    clearAuth();
    throw new ApiError(401, 'La sesión ya no corresponde a esta cuenta.');
  }
  refreshSessionUser(user);
  return user;
}
export async function logout() {
  try {
    if (session()) await api.post('/auth/logout', {});
  } finally {
    try {
      discardCheckout();
      clearFavorites();
      writeCart([]);
      writeCoupon('');
    } finally {
      clearAuth();
    }
  }
}
export const myOrders = (page) =>
  api.get(`/pedidos/mis-pedidos?page=${page}&limit=10`);
