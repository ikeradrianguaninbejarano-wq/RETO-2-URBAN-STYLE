export const money = (cents, currency = 'USD') =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency }).format(cents / 100);
export const escape = (value) => String(value).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
