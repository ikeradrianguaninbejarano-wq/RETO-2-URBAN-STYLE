import { api } from './api';
// El catálogo ya incluye IVA. Los totales finales provienen de /cotizaciones.
export const unitPrice = (product) => product.price;
export const normalizeCoupon = (code) =>
  String(code ?? '')
    .trim()
    .toUpperCase();
export function validateCoupon(code) {
  const value = normalizeCoupon(code);
  if (!value || value.length > 30)
    throw new Error('Escribe un cupón de hasta 30 caracteres.');
  return value;
}
export const orderItems = (rows) =>
  rows.map(({ id, size, color, quantity }) => ({ id, size, color, quantity }));
export const emptyTotals = () => ({
  currency: 'USD',
  originalSubtotal: 0,
  subtotal: 0,
  productDiscount: 0,
  couponDiscount: 0,
  coupon: '',
  discount: 0,
  tax: 0,
  shipping: 0,
  total: 0,
  items: [],
});
export async function quotePurchase(
  rows,
  coupon = '',
  { email = '', deliveryMode = 'ENVIO' } = {},
) {
  if (!rows.length) return emptyTotals();
  const result = await api.post('/cotizaciones', {
    items: orderItems(rows),
    coupon: normalizeCoupon(coupon),
    deliveryMode,
    ...(email ? { email } : {}),
  });
  if (
    !result ||
    result.currency !== 'USD' ||
    !Array.isArray(result.items) ||
    ![
      'originalSubtotal',
      'subtotal',
      'discount',
      'shipping',
      'total',
      'tax',
    ].every((k) => Number.isSafeInteger(result[k]) && result[k] >= 0)
  )
    throw new Error('La API devolvió una cotización incorrecta.');
  return result;
}
