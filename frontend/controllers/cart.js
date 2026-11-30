import { undo } from '../views/store-experience.js';
import { addItem } from '../models/cart.js';
import { loadProducts } from '../models/catalog.js';
import { readCart, readCoupon, readCartState } from '../models/storage.js';
import { priceCart, updateItem, removeItem } from '../models/cart.js';
import { quotePurchase, emptyTotals } from '../models/pricing.js';
import { cartView } from '../views/cart.js';
import { emptyCart } from '../views/states.js';
import { save } from './cart-state.js';
import { $, feedback, fail } from './ui.js';
export async function cart() {
  const products = await loadProducts();
  let revision = 0;
  let focusTarget = '',removed=null,afterRemoval='';
  const render = async () => {
    const current = ++revision;
    const restoreFocus = focusTarget;
    const rows = priceCart(readCart(), products);
    $("#cart").setAttribute("aria-busy", "false");
    const state = readCartState();
    $('#cart-updated').textContent = state.updatedAt ? `Última actualización: ${new Date(state.updatedAt).toLocaleString('es-EC')}` : 'El carrito aún no tiene cambios guardados.';
    $("#bag-title").textContent =
      `TU BOLSA (${rows.reduce((n, r) => n + r.quantity, 0)}).`;
    if (!rows.length) {
      $("#cart").innerHTML =
        emptyCart();
      if (current === revision) focusTarget = '';
      return;
    }
    const coupon = readCoupon();
    $('#cart').setAttribute('aria-busy', 'true');
    $('#cart').innerHTML = cartView(rows, { ...emptyTotals(), error: 'Calculando importes con la tienda…' }, coupon);
    let amounts;
    try { amounts = await quotePurchase(rows, coupon); }
    catch (error) { amounts = { ...emptyTotals(), error: error.message }; }
    if (current !== revision) return;
    $('#cart').innerHTML = cartView(rows, amounts, coupon);
    $('#cart').setAttribute('aria-busy', 'false');
    if (restoreFocus) document.querySelector(restoreFocus)?.focus();
    if (current === revision && focusTarget === restoreFocus) focusTarget = '';
  };
  const update = (index, quantity, focus) => {
    const rows = readCart();
    focusTarget = focus;
    save(updateItem(rows, index, quantity, products));
    feedback("Cantidad actualizada.");
  };
  $("#cart").addEventListener("change", (event) => {
    if(event.target.matches('[data-edit-variant-row] [data-variant-color]') && event.target.value !== ''){
      try{const index=Number(event.target.closest('[data-edit-variant-row]').dataset.editVariantRow),items=readCart(),row=items[index],product=products.find(p=>p.id===row.id),variant=product.variants[Number(event.target.value)],next=addItem(items.filter((_,i)=>i!==index),product,variant,row.quantity);save(next);feedback('Talla y color actualizados.');}catch(error){fail(error);render();}return;
    }
    if (!event.target.matches("[data-quantity]")) return;
    try {
      if (!event.target.checkValidity()) {
        event.target.reportValidity();
        return;
      }
      const index = Number(event.target.dataset.quantity);
      update(index, Number(event.target.value), `#qty-${index}`);
    } catch (error) {
      fail(error);
    }
  });
  $("#cart").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    try {
      if (button.hasAttribute('data-quote-retry')) { render(); return; }
      if (button.hasAttribute('data-clear')) {
        save([]); feedback('Bolsa vaciada.'); $('#feedback').focus();
      }
      if (button.hasAttribute("data-remove")) {
        const rows = readCart();
        removed=rows;const next=removeItem(rows,Number(button.dataset.remove));afterRemoval=JSON.stringify(next);save(next);
        document.querySelector('#cart-undo')?.remove();document.querySelector('#cart').insertAdjacentHTML('beforebegin',undo());
        feedback("Prenda eliminada de la bolsa.");
        $("#feedback").focus();
      }
      if (button.hasAttribute("data-step")) {
        const index = Number(button.dataset.row),
          input = $(`#qty-${index}`),
          next = Number(input.value) + Number(button.dataset.step);
        if (next >= 1 && next <= Number(input.max))
          update(
            index,
            next,
            `[data-row="${index}"][data-step="${button.dataset.step}"]:not(:disabled)`,
          );
        if (!document.activeElement?.closest(".quantity-control"))
          $(`#qty-${index}`)?.focus();
      }
    } catch (error) {
      fail(error);
    }
  });
  document.addEventListener('click',event=>{if(!event.target.closest('[data-undo-cart]'))return;try{if(!removed||JSON.stringify(readCart())!==afterRemoval)throw new Error('La bolsa cambió. Añade la prenda de nuevo desde el catálogo.');save(removed);removed=null;document.querySelector('#cart-undo')?.remove();feedback('Prenda recuperada.');}catch(error){fail(error);}});
  window.addEventListener("urban-cart-changed", render);
  window.addEventListener("urban-pricing-changed", render);
  await render();
}
