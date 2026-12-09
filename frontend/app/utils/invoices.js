import { api } from './api';
export async function loadInvoices(page = 1, personal = false) {
  if (!Number.isInteger(page) || page < 1)
    throw new Error('Página de facturas inválida.');
  const result = await api.get(
      `${personal ? '/facturas/mias' : '/gestion/negocio/facturas'}?page=${page}&limit=12`,
    ),
    p = result?.pagination;
  if (
    !p ||
    p.page !== page ||
    p.limit !== 12 ||
    !Number.isSafeInteger(p.total) ||
    p.total < 0 ||
    p.totalPages !== Math.ceil(p.total / 12) ||
    !Array.isArray(result.data) ||
    result.data.length > 12 ||
    result.data.some(
      (row) =>
        !Number.isSafeInteger(row.id) ||
        row.id < 1 ||
        !Number.isSafeInteger(row.orderId) ||
        row.orderId < 1 ||
        !Number.isSafeInteger(row.total) ||
        row.total < 0 ||
        row.currency !== 'USD' ||
        typeof row.number !== 'string' ||
        typeof row.date !== 'string',
    )
  )
    throw new Error('La API devolvió un listado de facturas inválido.');
  return result;
}
