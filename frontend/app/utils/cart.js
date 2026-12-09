export function priceCart(items, products) {
  return items.map((row) => {
    const p = products.find((p) => p.id === row.id);
    const v = p?.variants.find(
      (v) => v.size === row.size && v.color === row.color,
    );
    return {
      ...row,
      p,
      v,
      valid:
        !!v &&
        Number.isInteger(row.quantity) &&
        row.quantity >= 1 &&
        row.quantity <= Math.min(v.stock, 20),
    };
  });
}
export function addItem(items, product, variant, quantity = 1) {
  if (!product || !variant || !product.variants.includes(variant))
    throw new Error('Elige una talla disponible.');
  const next = items.map((r) => ({ ...r }));
  const row = next.find(
    (r) =>
      r.id === product.id &&
      r.size === variant.size &&
      r.color === variant.color,
  );
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity + (row?.quantity || 0) > Math.min(variant.stock, 20)
  )
    throw new Error(
      'La cantidad supera el stock disponible o el máximo de 20 unidades por talla. Revisa tu bolsa.',
    );
  if (!row && next.length >= 40)
    throw new Error('Tu bolsa ya contiene el máximo de 40 variantes.');
  if (row) row.quantity += quantity;
  else
    next.push({
      id: product.id,
      size: variant.size,
      color: variant.color,
      quantity,
    });
  return next;
}
export function updateItem(items, index, quantity, products) {
  if (!Number.isInteger(index) || !items[index])
    throw new Error('La prenda ya no está en la bolsa.');
  const next = items.map((r) => ({ ...r }));
  next[index].quantity = quantity;
  if (!priceCart(next, products)[index].valid)
    throw new Error(
      'Introduce una cantidad entera entre 1 y el stock disponible, con un máximo de 20.',
    );
  return next;
}
export function removeItem(items, index) {
  return items.filter((_, i) => i !== index);
}
