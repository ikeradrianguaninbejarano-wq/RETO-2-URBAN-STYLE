import { variantSelector } from './variant-selection.js';
import { escape as e } from './format.js';
export const chips = rows => rows.length?`<div class="ux-filter-chips" aria-label="Filtros seleccionados">${rows.map(([id,label])=>`<button type="button" data-clear-filter="${e(id)}" aria-label="Quitar filtro ${e(label)}">${e(label)} ×</button>`).join('')}</div>`:'';
export const undo = () => '<div class="ux-undo" id="cart-undo" role="status"><span>Prenda eliminada de la bolsa.</span><button type="button" data-undo-cart>Deshacer</button></div>';
export const variants = (row,index) => row.p ? `<div data-edit-variant-row="${index}">${variantSelector(row.p,'bag-'+index,row.v)}</div>` : '';
export const categoryStrip = () => '<nav class="ux-category-strip" aria-label="Explorar prendas"><a href="catalogo.html?categoria=Camisetas">Camisetas</a><a href="catalogo.html?categoria=Pantalones">Pantalones</a><a href="catalogo.html?categoria=Sudaderas">Sudaderas</a><a href="catalogo.html">Toda la colección ↗</a></nav>';

export const favoritesBack = () => '<button type="button" class="favorites-back" id="favorites-back"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m12 5-7 7 7 7M5 12h15"/></svg> Volver al catálogo</button>';
