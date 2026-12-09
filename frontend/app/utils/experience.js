import { api } from './api';
import { localCode } from './local-code';
import { accountKey } from './session';
import { readSession, writeSession, removeSession } from './storage';
const root = '/gestion/experiencia';
const query = (values) =>
  new URLSearchParams(
    Object.entries(values).filter(([, v]) => v !== '' && v !== undefined),
  ).toString();
export const summary = () => api.get(root + '/resumen');
export const orders = (values) => api.get(root + '/pedidos?' + query(values));
export const products = (values) =>
  api.get(root + '/productos?' + query(values));
export const variants = (values) =>
  api.get(root + '/variantes?' + query(values));
export const variant = (id) => api.get(root + '/variantes/' + id);
export const returns = (values) =>
  api.get(root + '/devoluciones?' + query(values));
export const purchases = (values) =>
  api.get(root + '/compras?' + query(values));
export const purchase = (id) => api.get(root + '/compras/' + id);
export const audit = (values) => api.get(root + '/auditoria?' + query(values));
export const restocks = () => api.get(root + '/reposicion');
export const restock = (body) => api.post(root + '/reposicion', body);
export const settings = () => api.get('/tienda/configuracion');
export const profile = (body) => api.patch('/auth/perfil', body);
export const password = (body) => api.post('/auth/contrasena', body);
export const users = (values) => api.get(root + '/usuarios?' + query(values));
export async function customerRequest(body) {
  const key = accountKey('urban-help-pending'),
    signature = JSON.stringify(body);
  let pending = readSession(key);
  if (pending && pending.signature !== signature)
    throw new Error(
      'Reintenta la consulta anterior antes de cambiar los datos.',
    );
  pending ||= { signature, operationKey: localCode() };
  if (!writeSession(key, pending))
    throw new Error(
      'Permite guardar la sesión para enviar la consulta sin duplicados.',
    );
  try {
    const result = await api.post('/solicitudes/clientes', {
      ...body,
      operationKey: pending.operationKey,
    });
    removeSession(key);
    return result;
  } catch (error) {
    if ([400, 403, 404, 409, 422].includes(error.status)) removeSession(key);
    throw error;
  }
}
