// Lectura de las líneas (prendas) de los formularios del panel.
export function formLines(form) {
  return [
    ...form.querySelectorAll(
      '[data-purchase-line],[data-receive-line],[data-return-line]',
    ),
  ].map((row) =>
    Object.fromEntries(
      [...row.querySelectorAll('input,select')].map((x) => [x.name, x.value]),
    ),
  );
}

// Unidades devueltas por el cliente, una línea por variante del pedido.
export function returnedItems(form) {
  const items = [...form.querySelectorAll('[data-return-line]')]
    .map((line) => ({
      variantId: Number(line.dataset.variant),
      quantity: Number(line.querySelector('[name^="quantity_"]').value),
      condition: line.querySelector('[name^="condition_"]').value,
    }))
    .filter((line) => line.quantity > 0);
  if (!items.length)
    throw new Error('Indica al menos una cantidad mayor que cero.');
  return items;
}

// Importes en dólares (decimales de la base de datos) a centavos.
export const cents = (value) => Math.round(Number(value) * 100);
