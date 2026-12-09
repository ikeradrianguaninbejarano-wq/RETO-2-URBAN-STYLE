// Formatos de la interfaz: moneda, fechas y nombres de estados.
export const money = (cents, currency = 'USD') =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency }).format(
    (Number(cents) || 0) / 100,
  );

export const date = (value) =>
  value
    ? new Date(value).toLocaleString('es-EC', {
        timeZone: 'America/Guayaquil',
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Sin registrar';

export const STATES = Object.freeze({
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmado',
  CANCELADA: 'Cancelado',
  PREPARADA: 'Preparado',
  ENVIADA: 'Enviado',
  ENTREGADA: 'Entregado',
  PAGADO: 'Pagado',
  NO_PAGADO: 'Sin pago',
  REEMBOLSADO: 'Reembolsado',
  REEMBOLSO_PARCIAL: 'Reembolso parcial',
  SIN_COBRO: 'Sin cobro',
  RECIBIDA: 'Recibida',
  PARCIAL: 'Recepción parcial',
  APROBADO: 'Aprobado',
  COMPLETADA: 'Completada',
  EN_REVISION: 'En revisión',
  RECIBIDA_SOLICITUD: 'Recibida',
  RESUELTA: 'Resuelta',
  admin: 'Administración',
  gestor_pedidos: 'Gestión de pedidos',
  inventario: 'Inventario',
  user: 'Cliente',
});

export const state = (value) => STATES[value] || value || 'Sin datos';

export const badgeTone = (value) =>
  [
    'CONFIRMADA',
    'APROBADO',
    'PAGADO',
    'ENTREGADA',
    'RECIBIDA',
    'RESUELTA',
  ].includes(value)
    ? 'positive'
    : ['CANCELADA', 'RECHAZADO'].includes(value)
      ? 'negative'
      : 'neutral';
