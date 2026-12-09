// Menú del panel del personal. Cada módulo tiene su propia página en admin/ y el permiso
// que necesita. El servidor vuelve a comprobar los roles en cada petición.
import { hasPermission } from './session';
import { adminPage } from './routes';

export const ADMIN_MODULES = Object.freeze({
  pedidos: {
    title: 'Pedidos y entregas',
    description: 'Verifica pagos y acompaña cada pedido hasta su entrega.',
    permission: 'orders',
  },
  facturas: {
    title: 'Facturación',
    description:
      'Emite, consulta e imprime los comprobantes de pedidos confirmados.',
    permission: 'orders',
  },
  posventa: {
    title: 'Devoluciones',
    description: 'Atiende prendas devueltas y consulta su seguimiento.',
    permission: 'orders',
  },
  inventario: {
    title: 'Inventario y kardex',
    description:
      'Consulta existencias por talla y color y registra ajustes justificados.',
    permission: 'inventory',
  },
  compras: {
    title: 'Compras y recepciones',
    description: 'Revisa compras pendientes y registra la mercadería recibida.',
    permission: 'inventory',
  },
  solicitudes: {
    title: 'Solicitudes de clientes',
    description: 'Atiende las consultas asignadas a tu área.',
    permission: 'panel',
  },
  catalogos: {
    title: 'Catálogos y proveedores',
    description: 'Gestiona variantes, proveedores y promociones.',
    permission: 'users',
  },
  reportes: {
    title: 'Reportes',
    description: 'Consulta ventas, existencias y costos de la tienda.',
    permission: 'users',
  },
  tablas: {
    title: 'Consulta de tablas',
    description: 'Revisa los registros autorizados en modo de solo lectura.',
    permission: 'users',
  },
  productos: {
    title: 'Productos',
    description: 'Fichas, fotografías, variantes y publicación.',
    permission: 'products',
  },
  equipo: {
    title: 'Clientes y personal',
    description: 'Cuentas, funciones y acceso del equipo.',
    permission: 'users',
  },
  promociones: {
    title: 'Promociones',
    description: 'Cupones, límites y productos elegibles.',
    permission: 'users',
  },
  auditoria: {
    title: 'Auditoría',
    description: 'Historial de responsables y operaciones.',
    permission: 'users',
  },
});

// Orden del menú según el perfil.
const ADMIN_ORDER = [
  'pedidos',
  'productos',
  'inventario',
  'compras',
  'posventa',
  'facturas',
  'solicitudes',
  'catalogos',
  'promociones',
  'equipo',
  'reportes',
  'auditoria',
  'tablas',
];
const ORDERS_ORDER = ['pedidos', 'facturas', 'posventa'];
const INVENTORY_ORDER = ['inventario', 'compras'];

function profile(user) {
  const admin = user.roles.includes('admin');
  const orders = hasPermission(user, 'orders');
  const inventory = hasPermission(user, 'inventory');
  if (admin) {
    return {
      admin,
      role: 'Administración',
      heading: 'El control de tu tienda',
      description:
        'Supervisa el catálogo, el equipo y las operaciones desde un mismo lugar.',
      order: ADMIN_ORDER,
    };
  }
  if (orders) {
    return {
      admin,
      role: inventory ? 'Pedidos e inventario' : 'Gestión de pedidos',
      heading: inventory
        ? 'Coordina pedidos y existencias'
        : 'Cada pedido, bien atendido',
      description:
        'Prioriza pedidos, facturas y entregas. Tus herramientas están listas.',
      order: [
        ...ORDERS_ORDER,
        ...(inventory ? INVENTORY_ORDER : []),
        'solicitudes',
      ],
    };
  }
  if (inventory) {
    return {
      admin,
      role: 'Inventario',
      heading: 'Tu inventario, al día',
      description: 'Controla entradas, lotes y existencias de cada prenda.',
      order: [...INVENTORY_ORDER, 'solicitudes'],
    };
  }
  return {
    admin,
    role: 'Cliente',
    heading: 'Tu espacio Urban Style',
    description: 'Sigue tus compras y encuentra tus comprobantes y consultas.',
    order: [...INVENTORY_ORDER, 'solicitudes'],
  };
}

// Módulos que el usuario puede abrir, con su página y su enlace.
export function workspaceFor(user) {
  const { order, ...data } = profile(user);
  const tasks = order
    .filter((id) => hasPermission(user, ADMIN_MODULES[id].permission))
    .map((id) => ({
      id,
      title: ADMIN_MODULES[id].title,
      description: ADMIN_MODULES[id].description,
      route: adminPage(id),
    }));
  return { ...data, tasks };
}

export function allowedModule(user, moduleId) {
  return workspaceFor(user).tasks.some((task) => task.id === moduleId);
}
