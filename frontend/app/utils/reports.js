// Filas legibles (cabeceras en español, fechas locales y moneda) para Reportes y Auditoría.
import { date } from './format';
import { decimal } from './labels';

// Fechas sin hora (DATE en PostgreSQL) se muestran sin desplazar el día por la zona horaria.
export const day = (value) =>
  value
    ? new Date(value).toLocaleDateString('es-EC', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';
const monthName = (value) =>
  new Date(`${value}-01T00:00:00Z`).toLocaleDateString('es-EC', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  });

export function salesSections(sales) {
  return {
    metrics: [
      ['Total vendido', decimal(sales.total)],
      ['Pedidos confirmados', sales.orders],
      ['Ticket promedio', decimal(sales.average)],
    ],
    byDay: sales.byDay.map((r) => ({
      Día: day(r.fecha),
      Pedidos: Number(r.pedidos),
      'Total vendido': decimal(r.total),
    })),
    byMonth: sales.byMonth.map((r) => ({
      Mes: monthName(r.mes),
      Pedidos: Number(r.pedidos),
      'Total vendido': decimal(r.total),
    })),
    top: sales.top.map((r) => ({
      Producto: r.producto,
      Unidades: Number(r.unidades),
      'Importe (con IVA)': decimal(r.importe),
    })),
  };
}

export const invoiceRows = (rows) =>
  rows.map((r) => ({
    Número: r.numero,
    Fecha: day(r.fecha),
    Cliente: r.cliente,
    Subtotal: decimal(r.subtotal),
    IVA: decimal(r.iva),
    Total: decimal(r.total),
    Estado: r.estado === 'ANULADA' ? 'Anulada' : 'Emitida',
  }));

export const movementRows = (rows) =>
  rows.map((r) => ({
    Fecha: date(r.fecha),
    Tipo: r.tipo,
    Sentido: Number(r.signo) < 0 ? 'Salida' : 'Entrada',
    Producto: r.producto,
    SKU: r.sku,
    Cantidad: Number(r.cantidad),
    'Valor al costo': decimal(r.valor),
  }));

export const promotionRows = (rows) =>
  rows.map((r) => ({
    Promoción: r.promocion,
    Código: r.codigo || 'Automática',
    Usos: Number(r.usos),
    'Monto descontado': decimal(r.descontado),
  }));

export const belowMinimumRows = (rows) =>
  rows.map((r) => ({
    SKU: r.sku,
    Producto: r.producto,
    'Unidades disponibles': Number(r.disponibles),
    Mínimo: Number(r.minimo),
  }));

// ----- Auditoría -----
export const MODULE_NAMES = Object.freeze({
  ENTREGAS: 'Entregas',
  FACTURAS: 'Facturas',
  FACTURAS_COMPRA: 'Facturas de compra',
  PEDIDOS: 'Pedidos',
  VENTAS: 'Ventas',
  PAGOS_DEMO: 'Pagos',
  COMPRADOR_PEDIDO: 'Datos del comprador',
  OPERACION: 'Operaciones',
  PROMOCIONES: 'Promociones',
  SOLICITUDES: 'Solicitudes',
  SOLICITUD_ORIGEN: 'Solicitudes',
  SOLICITUD_ENVIO: 'Solicitudes',
  VARIANTES: 'Variantes',
  CATALOGOS: 'Catálogos',
  PROVEEDORES: 'Proveedores',
  COMPRAS: 'Compras',
  INVENTARIO: 'Inventario',
  REPOSICION: 'Reposición',
  PRODUCTOS: 'Productos',
  USUARIOS: 'Usuarios',
  ROLES: 'Roles',
});
const ACTION_NAMES = Object.freeze({
  CREAR: 'Creó',
  ACTUALIZAR: 'Actualizó',
  ELIMINAR: 'Eliminó',
  EMITIR: 'Emitió',
  REGISTRAR: 'Registró',
  CONFIRMAR: 'Confirmó',
  CANCELAR: 'Canceló',
  RESPONDER: 'Respondió',
  APROBADO: 'Aprobó',
  GUARDAR: 'Guardó',
  VINCULAR: 'Vinculó',
  METODO_PAGO: 'Registró método de pago',
  PREPARADA: 'Preparado',
  ENVIADA: 'Enviado',
  ENTREGADA: 'Entregado',
  MINIMO: 'Cambió el mínimo',
  PRODUCTOS: 'Asignó productos',
});
const ROLE_NAMES = {
  admin: 'Administración',
  gestor_pedidos: 'Gestión de pedidos',
  inventario: 'Inventario',
};
const OPERATION_KINDS = {
  compra: 'una compra a proveedor',
  recepcion: 'una recepción de compra',
  ajuste: 'un ajuste de inventario',
  devolucion: 'una devolución de cliente',
  reembolso: 'un reembolso',
  'pago-compra': 'un pago a proveedor',
  'devolucion-compra': 'una devolución a proveedor',
  reintegro: 'un reintegro de proveedor',
};

const isNumber = (value) => /^\d+$/.test(String(value ?? ''));

// Traduce módulo/acción/registro a una frase legible.
export function describe({ module, action, record }) {
  const n = isNumber(record) ? record : null;
  const known = {
    'ENTREGAS/PREPARADA': `Marcó como preparado el pedido #${n}`,
    'ENTREGAS/ENVIADA': `Registró el despacho del pedido #${n}`,
    'ENTREGAS/ENTREGADA': `Marcó como entregado el pedido #${n}`,
    'FACTURAS/EMITIR': `Emitió la factura #${n}`,
    'FACTURAS_COMPRA/REGISTRAR': `Registró la factura de la compra #${n}`,
    'PEDIDOS/METODO_PAGO': `Registró el método de pago del pedido #${n}`,
    'VENTAS/CONFIRMAR': `Confirmó el pago del pedido #${n}`,
    'COMPRADOR_PEDIDO/GUARDAR': `Guardó los datos del comprador del pedido #${n}`,
    'COMPRAS/CANCELAR': `Canceló la compra #${n}`,
    'SOLICITUDES/RESPONDER': `Respondió la solicitud #${n}`,
    'PROMOCIONES/PRODUCTOS': `Asignó productos a la promoción #${n}`,
    'INVENTARIO/MINIMO': `Cambió el stock mínimo de la variante #${n}`,
  }[`${module}/${action}`];
  if (known && n) return known;
  if (module === 'PAGOS_DEMO')
    return 'Aprobó el pago de un pedido en el checkout';
  if (module === 'OPERACION') {
    const kind = String(record || '').split(':')[0];
    return `Registró ${OPERATION_KINDS[kind] || 'una operación'}`;
  }
  const verb = ACTION_NAMES[action] || action;
  const target = (MODULE_NAMES[module] || module).toLowerCase();
  return `${verb} · ${target}${n ? ` #${n}` : ''}`;
}

export function userLabel(row) {
  if (!row.personId) return 'Cliente (sin sesión)';
  const roles = (row.roles || []).map((r) => ROLE_NAMES[r] || r).join(', ');
  const name = row.personName || `Personal #${row.personId}`;
  return roles ? `${name} (${roles})` : name;
}

// Registro afectado legible: sin claves técnicas largas.
const recordLabel = (record) =>
  isNumber(record)
    ? `#${record}`
    : String(record || '—').includes(':')
      ? 'Operación registrada'
      : String(record || '—');

export const auditRows = (rows) =>
  rows.map((r) => ({
    Fecha: date(r.date),
    Usuario: userLabel(r),
    Módulo: MODULE_NAMES[r.module] || r.module,
    Acción: ACTION_NAMES[r.action] || r.action,
    'Registro afectado': recordLabel(r.record),
    Descripción: describe(r),
  }));

// ----- Rango de fechas de los reportes (días de Ecuador, YYYY-MM-DD) -----
const ecuadorDay = (date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Guayaquil',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

// Últimos 30 días hasta hoy (igual que el backend cuando no recibe fechas).
export function defaultRange(now = new Date()) {
  const to = ecuadorDay(now);
  const from = new Date(Date.parse(to + 'T00:00:00Z') - 29 * 86400000)
    .toISOString()
    .slice(0, 10);
  return { from, to };
}

// '' si el rango es válido; si "Desde" es mayor que "Hasta", el mensaje de error.
export const rangeError = (from, to) =>
  from && to && from > to
    ? 'La fecha «Desde» no puede ser posterior a «Hasta».'
    : '';
