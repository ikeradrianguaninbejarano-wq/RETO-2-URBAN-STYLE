import { escape as e } from './format.js';
import { sizesFor, colorsFor, availability } from '../models/variant-selection.js';
export function colorOptions(product,size,selected='') { return '<option value="">Elige un color</option>'+colorsFor(product,size).map(v=>`<option value="${v.index}" ${String(v.index)===String(selected)?'selected':''}>${e(v.color)}${v.stock ? '' : ' · Sin stock'}</option>`).join(''); }
export function variantSelector(product,prefix,initial) {
 const selected=initial ? product.variants.findIndex(v=>v.size===initial.size&&v.color===initial.color) : '';
 return `<div class="variant-selector" data-variant-selector="${product.id}"><label for="${prefix}-size">Talla<select id="${prefix}-size" name="size" data-variant-size required><option value="">Elige tu talla</option>${sizesFor(product).map(size=>`<option value="${e(size)}" ${initial?.size===size?'selected':''}>${e(size)}</option>`).join('')}</select></label><label for="${prefix}-color" data-color-field ${initial?'':'hidden'}>Color<select id="${prefix}-color" name="variant" data-variant-color required ${initial?'':'disabled'}>${initial?colorOptions(product,initial.size,selected):'<option value="">Primero elige una talla</option>'}</select></label><p class="variant-availability" data-variant-stock role="status" aria-live="polite">${e(availability(initial))}</p></div>`;
}
