import { hasPermission } from './session.js';
const modules = {
  pedidos: ['Pedidos y entregas', 'Verifica pagos y acompaña cada pedido hasta su entrega.', 'orders'],
  facturas: ['Facturación', 'Emite, consulta e imprime los comprobantes de pedidos confirmados.', 'orders'],
  posventa: ['Devoluciones', 'Atiende prendas devueltas y consulta su seguimiento.', 'orders'],
  inventario: ['Inventario y kardex', 'Consulta existencias por talla y color y registra ajustes justificados.', 'inventory'],
  compras: ['Compras y recepciones', 'Revisa compras pendientes y registra la mercadería recibida.', 'inventory'],
  solicitudes: ['Solicitudes de clientes', 'Atiende las consultas asignadas a tu área.', 'panel'],
  catalogos: ['Catálogos y proveedores', 'Gestiona variantes, proveedores y promociones.', 'users'],
  reportes: ['Reportes', 'Consulta ventas, existencias y costos de la tienda.', 'users'],
  tablas: ['Consulta de tablas', 'Revisa los registros autorizados en modo de solo lectura.', 'users'],
  productos: ['Productos', 'Fichas, fotografías, variantes y publicación.', 'products'],
  equipo: ['Clientes y personal', 'Cuentas, funciones y acceso del equipo.', 'users'],
  promociones: ['Promociones', 'Cupones, límites y productos elegibles.', 'users'],
  auditoria: ['Auditoría', 'Historial de responsables y operaciones.', 'users'],
};
export function workspaceFor(user) {
  const admin = user.roles.includes('admin'), orders = hasPermission(user, 'orders'), inventory = hasPermission(user, 'inventory');
  const role = admin ? 'Administración' : orders && inventory ? 'Pedidos e inventario' : orders ? 'Gestión de pedidos' : inventory ? 'Inventario' : 'Cliente';
  const heading = admin ? 'El control de tu tienda' : orders && inventory ? 'Coordina pedidos y existencias' : orders ? 'Cada pedido, bien atendido' : inventory ? 'Tu inventario, al día' : 'Tu espacio Urban Style';
  const description = admin ? 'Supervisa el catálogo, el equipo y las operaciones desde un mismo lugar.' : orders ? 'Prioriza pedidos, facturas y entregas. Tus herramientas están listas.' : inventory ? 'Controla entradas, lotes y existencias de cada prenda.' : 'Sigue tus compras y encuentra tus comprobantes y consultas.';
  const priority = admin ? ['pedidos', 'productos', 'inventario', 'compras', 'posventa', 'facturas', 'solicitudes', 'catalogos', 'promociones', 'equipo', 'reportes', 'auditoria', 'tablas'] : orders ? ['pedidos', 'facturas', 'posventa', ...(inventory ? ['inventario', 'compras'] : []), 'solicitudes'] : ['inventario', 'compras', 'solicitudes'];
  const tasks = priority.filter(id => hasPermission(user, modules[id][2])).map(id => ({ id, title: modules[id][0], description: modules[id][1], href: `negocio.html?modulo=${id}` }));
  return { role, heading, description, tasks, admin };
}
export function allowedModule(user, module) {
  return workspaceFor(user).tasks.some(task => task.id === module);
}
