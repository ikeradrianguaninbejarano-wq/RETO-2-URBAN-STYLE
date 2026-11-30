import { loadProducts } from '../models/catalog.js';
import { selectedVariant, availability } from '../models/variant-selection.js';
import { colorOptions } from '../views/variant-selection.js';
export function initializeVariantSelection() {
 document.addEventListener('change', async event => {
  if(!event.target.matches('[data-variant-size],[data-variant-color]'))return;
  const root=event.target.closest('[data-variant-selector]');
  try {
   const products=await loadProducts(), product=products.find(p=>p.id===Number(root.dataset.variantSelector));if(!product)return;
   const size=root.querySelector('[data-variant-size]'),color=root.querySelector('[data-variant-color]');
   if(event.target===size){color.innerHTML=colorOptions(product,size.value);color.disabled=!size.value;root.querySelector('[data-color-field]').hidden=!size.value;}
   const variant=selectedVariant(product,color.value),form=root.closest('form');
   root.querySelector('[data-variant-stock]').textContent=availability(variant);
   root.querySelector('[data-variant-stock]').classList.toggle('is-unavailable',Boolean(variant&&!variant.stock));
   if(form){const button=form.querySelector('button[type="submit"],button.button');if(button)button.disabled=!variant||variant.stock<=0;const quantity=form.querySelector('#quantity');if(quantity){quantity.disabled=!variant||!variant.stock;quantity.max=Math.min(variant?.stock||0,20);quantity.value=1;}}
  }catch{root.querySelector('[data-variant-stock]').textContent='No se pudo consultar la disponibilidad. Vuelve a elegir tu talla.';}
 });
}
