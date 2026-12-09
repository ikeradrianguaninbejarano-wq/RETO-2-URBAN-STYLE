// Presentación legible de lotes y kardex (etiquetas en español, fechas locales y moneda).
import { date } from './format';
import { decimal } from './labels';

// Una fila del kardex con cabeceras legibles; sin ids internos repetidos.
export function kardexRows(rows = []) {
  return rows.map((r) => ({
    'N.º': r.num_movimiento ?? r.num_kardex,
    Fecha: date(r.fecha_movimiento),
    Tipo: Number(r.signo) < 0 ? 'Salida' : 'Entrada',
    Cantidad: Number(r.cantidad),
    'Costo unitario': decimal(r.costo_unitario),
    'Valor del movimiento': decimal(r.valor_movimiento),
    'Saldo (unidades)': Number(r.saldo_cantidad),
    'Saldo (USD)': decimal(r.valor_saldo),
  }));
}

// Validación del ajuste de un lote: una salida no puede superar el saldo.
export function adjustmentState(balance, direction, quantity) {
  const current = Math.max(0, Number(balance) || 0);
  const amount = Number(quantity);
  let error = '';
  if (!Number.isInteger(amount) || amount < 1)
    error = 'La cantidad debe ser un número entero mayor que 0.';
  else if (direction === 'SALIDA' && amount > current)
    error =
      current > 0
        ? `La salida no puede superar el saldo del lote (${current} unidades).`
        : 'El lote no tiene unidades disponibles para una salida.';
  const change = direction === 'ENTRADA' ? amount || 0 : -(amount || 0);
  return { error, result: Math.max(0, current + change) };
}
