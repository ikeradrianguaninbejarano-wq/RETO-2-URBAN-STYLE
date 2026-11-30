import { selectedVariant } from '../models/variant-selection.js';
import { loadProducts, loadProduct } from '../models/catalog.js';
import { readCart } from '../models/storage.js';
import { favorites } from '../models/preferences.js';
import { addItem } from '../models/cart.js';
import { productCard, detailView } from '../views/product.js';
import { missingProduct } from '../views/states.js';
import { save } from './cart-state.js';
import { $, feedback, fail } from './ui.js';
export async function detail() {
  const products = await loadProducts();
  let p;
  try { p = await loadProduct(Number(new URLSearchParams(location.search).get('id'))); }
  catch (error) { if (error.status !== 404) throw error; }
  if (!p) {
    $("#product").innerHTML =
      missingProduct();
    $("#product").setAttribute("aria-busy", "false");
    return;
  }
  document.title = `${p.name} | URBAN STYLE`;
  $("#product").innerHTML = detailView(p);
  $("#product").setAttribute("aria-busy", "false");
  $("#recommended").innerHTML = products.filter(r => r.id !== p.id).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)).slice(0, 3)
    .map((r) => productCard(r, favorites()))
    .join("");
  const form = $("#add");
  const variant = () => selectedVariant(p, form.elements.variant.value);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      const v = variant(),
        quantity = Number($("#quantity").value),
        rows = readCart();
      save(addItem(rows, p, v, quantity));
      document.dispatchEvent(new Event("urban-item-added"));
      feedback(
        "Prenda añadida a tu bolsa. Puedes seguir explorando o abrirla para revisar.",
      );
    } catch (error) {
      fail(error);
    }
  });
}
