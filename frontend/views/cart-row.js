import { escape as e, money } from './format.js';
import { variants as variantEditor } from './store-experience.js';
import { priceLabel } from './product.js';
import { unitPrice } from '../models/pricing.js';

export function quantityControl(row, index, drawer = false) {
  const prefix = drawer ? 'drawer-qty' : 'qty';
  const name = e(row.p?.name || 'prenda');
  const max = Math.min(20, row.v?.stock ?? 0);
  const step = (value, label, disabled) => `
    <button type="button"
      ${drawer ? `data-drawer-step="${value}" data-index="${index}"` : `data-step="${value}" data-row="${index}"`}
      aria-label="${label} cantidad de ${name}" ${disabled ? 'disabled' : ''}>${value < 0 ? '−' : '+'}</button>`;
  return `<div class="quantity-control">
    ${step(-1, 'Reducir', row.quantity === 1)}
    <label class="sr-only" for="${prefix}-${index}">Cantidad de ${name}</label>
    <input id="${prefix}-${index}" ${drawer ? 'data-drawer-quantity' : 'data-quantity'}="${index}"
      type="number" min="1" max="${max}" value="${row.quantity}">
    ${step(1, 'Aumentar', row.quantity >= max)}
  </div>`;
}

function productName(row) {
  return row.p ? `<a href="producto.html?id=${row.id}">${e(row.p.name)}</a>` : 'Prenda no disponible';
}

function removeButton(row, index, drawer = false) {
  return `<button type="button" class="${drawer ? 'drawer-remove' : 'remove'}"
    ${drawer ? 'data-drawer-remove' : 'data-remove'}="${index}"
    aria-label="Eliminar ${e(row.p?.name || 'prenda')}">Eliminar</button>`;
}

export function cartRow(row, index) {
  return `<article class="cart-row">
    ${row.p ? `<img src="${e(row.p.image)}" alt="${e(row.p.name)}" width="140" height="178">` : '<span>Sin imagen</span>'}
    <div>
      <h2>${productName(row)}</h2>
      <p>Color: ${e(row.color)} · Talla: ${e(row.size)}</p>
      <p class="line-price">${row.p ? priceLabel(row.p) : money(0)}</p>
      ${row.valid ? '' : '<p>Stock insuficiente. Reduce la cantidad o elimina esta prenda.</p>'}
      ${variantEditor(row,index)}
      <div class="row-actions">${quantityControl(row, index)}${removeButton(row, index)}</div>
    </div>
  </article>`;
}

export function drawerRow(row, index) {
  return `<article class="drawer-item">
    ${row.p ? `<a href="producto.html?id=${row.id}" tabindex="-1" aria-hidden="true"><img src="${e(row.p.image)}" alt="" width="100" height="130"></a>` : '<span>Sin imagen</span>'}
    <div>
      <h3>${productName(row)}</h3>
      <p class="small muted">${e(row.size)} / ${e(row.color)}</p>
      <p class="drawer-price">${money(row.p ? unitPrice(row.p) * row.quantity : 0)}</p>
      ${row.valid ? '' : '<p class="field-error">Revisa la cantidad o elimina esta prenda.</p>'}
      <div class="drawer-row-actions">${quantityControl(row, index, true)}${removeButton(row, index, true)}</div>
    </div>
  </article>`;
}
