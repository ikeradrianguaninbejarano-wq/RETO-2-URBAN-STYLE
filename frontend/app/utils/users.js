import { api } from './api';
export const loadUsers = () => api.get('/usuarios?limit=100&page=1');
export const loadRoles = () => api.get('/roles');
export const loadAssignments = () => api.get('/usuarios-roles');
export const createStaff = (input) => api.post('/usuarios', input);
export const changeActive = (id, active) =>
  api.patch('/usuarios/' + id, { active });
export const addAssignment = (userId, roleId) =>
  api.post('/usuarios-roles', { userId, roleId });
export const removeAssignment = (userId, roleId) =>
  api.delete(`/usuarios-roles/${userId}/${roleId}`);
export const editRole = (id, input) => api.put('/roles/' + id, input);
export const loadOrders = (page) => api.get(`/pedidos?page=${page}&limit=10`);
export const loadInventory = () => api.get('/gestion/inventario/stock');
