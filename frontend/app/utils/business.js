import { api } from './api';
const root = '/gestion/negocio';
export const options = () => api.get(root + '/opciones');
export const table = (name, page = 1) =>
  api.get(`${root}/tablas/${encodeURIComponent(name)}?page=${page}&limit=25`);
export const reports = (range = {}) =>
  api.get(
    root +
      '/reportes?' +
      new URLSearchParams(
        Object.entries(range).filter(([, v]) => v !== '' && v != null),
      ),
  );
export const inventory = (params) =>
  api.get(root + '/inventario?' + new URLSearchParams(params));
export const purchases = (page = 1) =>
  api.get(root + `/compras?page=${page}&limit=25`);
export const purchase = (id) => api.get(root + '/compras/' + id);
export const send = (path, data, method = 'post') =>
  api[method](root + path, data);
export const invoice = (id) => api.get('/facturas/' + id);
export const orderInvoice = (code) =>
  api.get('/pedidos/' + encodeURIComponent(code) + '/factura');
export const issueInvoice = (code, identification) =>
  api.post('/pedidos/' + encodeURIComponent(code) + '/factura', {
    identification,
  });
export const allOrders = (page = 1) =>
  api.get('/pedidos?page=' + page + '&limit=25');
export const orderDetail = (id) => api.get(root + '/pedidos/' + id);
export const requests = (page = 1) =>
  api.get(root + '/solicitudes?page=' + page + '&limit=25');
export const myRequests = () => api.get('/solicitudes/mias?limit=25');
export const savePromotion = (id, data) =>
  api[id ? 'put' : 'post']('/gestion/promociones' + (id ? '/' + id : ''), data);
export const deactivatePromotion = (id) =>
  api.delete('/gestion/promociones/' + id);
export const stockAlerts = (page = 1, limit = 10) =>
  api.get(root + `/alertas-stock?page=${page}&limit=${limit}`);
export const setMinimum = (id, minimum) =>
  api.patch(root + `/variantes/${id}/minimo`, { minimum });
