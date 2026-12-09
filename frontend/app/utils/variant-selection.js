export const sizesFor = (product) => [
  ...new Set(product.variants.map((v) => v.size)),
];
export const colorsFor = (product, size) =>
  product.variants
    .map((variant, index) => ({ ...variant, index }))
    .filter((v) => v.size === size);
export function selectedVariant(product, index) {
  return /^\d+$/.test(String(index ?? ''))
    ? product.variants[Number(index)]
    : undefined;
}
export function availability(variant) {
  return !variant
    ? 'Elige tu talla y color para ver la disponibilidad.'
    : variant.stock > 0
      ? variant.stock === 1
        ? '¡Última prenda disponible en esta combinación!'
        : '¡Hay ' + variant.stock + ' prendas disponibles en tu talla y color!'
      : 'Esta combinación está sin stock. Prueba otro color o talla.';
}
