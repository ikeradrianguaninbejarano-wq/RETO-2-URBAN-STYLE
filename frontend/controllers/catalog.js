import { loadProducts, loadProductPage, paginateProducts, filterProducts } from '../models/catalog.js';
import { readSession, writeSession } from '../models/storage.js';
import { favorites } from '../models/preferences.js';
import { chips, favoritesBack } from '../views/store-experience.js';
import { productCard } from '../views/product.js';
import { emptyCatalog } from '../views/states.js';
import { paginationView } from '../views/pagination.js';
import { $, feedback, fail } from './ui.js';
export async function catalog() {
  const products = await loadProducts();
  for (const [id, values] of [['category', products.map(p => p.category)], ['size', products.flatMap(p => p.variants.map(v => v.size))], ['color', products.flatMap(p => p.variants.map(v => v.color))]]) {
    const select = $('#' + id), first = select.options[0];
    select.replaceChildren(first);
    for (const value of [...new Set(values)]) { const option = document.createElement('option'); option.value = value; option.textContent = value; select.append(option); }
  }
  const params = new URLSearchParams(location.search);
  const paginated = document.body.dataset.page === 'catalogo.html';
  let currentPage = /^\d{1,8}$/.test(params.get('page') ?? '') ? Math.max(1, Number(params.get('page'))) : 1;
  let renderVersion = 0;
  const tabs = $('#category-tabs');
  tabs.replaceChildren();
  const categories = new Map([['', products.length]]);
  for (const product of products) categories.set(product.category, (categories.get(product.category) ?? 0) + 1);
  for (const [category, count] of categories) {
    const button = document.createElement('button');
    button.type = 'button'; button.dataset.category = category;
    button.textContent = `${category || 'Todo'} (${count})`;
    tabs.append(button);
  }
  const names = {
    q: "search",
    categoria: "category",
    talla: "size",
    color: "color",
    precio: "price",
    orden: "sort",
  };
  const previousFilters = readSession('urban-catalog-filters', {});
  if (![...params.keys()].some((key) => key in names)) {
    for (const [key, value] of Object.entries(previousFilters.values || {}))
      if (key in names && typeof value === 'string') params.set(key, value);
  }
  for (const [key, id] of Object.entries(names))
    if (params.has(key)) {
      $("#" + id).value = params.get(key);
      if ($("#" + id).tagName === "SELECT" && !$("#" + id).value)
        $("#" + id).selectedIndex = 0;
    }
  const colorFilter = () => {
    const size = $('#size').value, category = $('#category').value;
    const select = $('#color'), previous = select.value;
    const first = document.createElement('option'); first.value = '';
    first.textContent = size ? 'Todos los colores' : 'Primero elige talla';
    select.replaceChildren(first); select.disabled = !size;
    if (size) for (const color of [...new Set(products.filter(p => !category || p.category === category).flatMap(p => p.variants).filter(v => v.size === size && v.stock > 0).map(v => v.color))]) {
      const option = document.createElement('option'); option.value = color; option.textContent = color; select.append(option);
    }
    if ([...select.options].some(option => option.value === previous)) select.value = previous;
  };
  colorFilter();
  let favoritesOnly = false;
  const render = async () => {
    const version = ++renderVersion;
    const rows = filterProducts(products, {
      search: $("#search").value,
      category: $("#category").value,
      size: $("#size").value,
      color: $("#color").value,
      price: $("#price").value,
      sort: $("#sort").value,
      favorites: favoritesOnly ? favorites() : null,
    });
    let result = paginateProducts(rows, currentPage, 10);
    if (paginated) {
      $('#products').setAttribute('aria-busy', 'true');
      try {
        const unfiltered = !favoritesOnly && !['search', 'category', 'size', 'color', 'price'].some(id => $('#' + id).value.trim()) && $('#sort').value === 'selection';
        if (unfiltered) result = await loadProductPage({ page: result.pagination.page, limit: 10 });
      } catch (error) {
        if (version !== renderVersion) return;
        $('#products').setAttribute('aria-busy', 'false');
        throw error;
      }
    }
    if (version !== renderVersion) return;
    currentPage = result.pagination.page;
    let chipRoot = document.querySelector('#active-filters');
    if(!chipRoot){chipRoot=document.createElement('div');chipRoot.id='active-filters';document.querySelector('#filters').after(chipRoot);}
    chipRoot.innerHTML=chips(['search','category','size','color','price'].filter(id=>document.querySelector('#'+id).value).map(id=>[id,document.querySelector('#'+id).tagName==='SELECT'?document.querySelector('#'+id).selectedOptions[0].textContent:document.querySelector('#'+id).value]));
    let back = document.querySelector('#favorites-back');
    if (favoritesOnly && !back) { $('#filters').insertAdjacentHTML('afterend', favoritesBack()); back = $('#favorites-back'); back.addEventListener('click', () => { favoritesOnly=false; $('#favorites-only').setAttribute('aria-pressed','false'); updateFilters(); $('#favorites-only').focus(); }); }
    if (back) back.hidden = !favoritesOnly;
    const visible = paginated ? result.data : rows;
    $("#count").textContent = `${paginated ? result.pagination.total : rows.length} productos`;
    $("#products").innerHTML = visible.length
      ? visible.map((p) => productCard(p, favorites())).join("")
      : emptyCatalog();
    $("#products").setAttribute("aria-busy", "false");
    $("#results-end").textContent = paginated
      ? (result.pagination.total ? `Mostrando ${(currentPage - 1) * 10 + 1}–${(currentPage - 1) * 10 + visible.length} de ${result.pagination.total} productos · Página ${currentPage} de ${result.pagination.totalPages}.` : 'No hay productos para estos filtros.')
      : `Has visto ${rows.length} de los ${products.length} productos del drop.`;
    if (paginated) {
      $('#catalog-pagination').innerHTML = paginationView(result.pagination);
      $('#catalog-pagination').hidden = result.pagination.totalPages < 2;
    }
    document
      .querySelectorAll("[data-category]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.category === $("#category").value),
        ),
      );
    const values = Object.fromEntries(Object.entries(names).map(([key, id]) => [key, $("#" + id).value]));
    writeSession('urban-catalog-filters', { values, updatedAt: new Date().toISOString() });
    if (document.body.dataset.page === "catalogo.html") {
      const query = new URLSearchParams();
      if (currentPage > 1) query.set('page', String(currentPage));
      for (const [key, id] of Object.entries(names)) {
        const value = $("#" + id).value.trim();
        if (value && !(key === "orden" && value === "selection"))
          query.set(key, value);
      }
      history.replaceState(
        null,
        "",
        `catalogo.html${query.size ? "?" + query : ""}`,
      );
    }
  };
  const updateFilters = () => { colorFilter(); currentPage = 1; render().catch(fail); };
  $("#filters").addEventListener("submit", (event) => {
    event.preventDefault();
    updateFilters();
  });
  $("#filters").addEventListener("change", updateFilters);
  $("#filters").addEventListener("reset", () => {
    favoritesOnly = false;
    $("#favorites-only").setAttribute("aria-pressed", "false");
    setTimeout(updateFilters, 0);
  });
  $("#category-tabs").addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (button) {
      $("#category").value = button.dataset.category;
      updateFilters();
    }
  });
  $("#favorites-only").addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;
    $("#favorites-only").setAttribute("aria-pressed", String(favoritesOnly));
    updateFilters();
  });
  if (paginated) $('#catalog-pagination').addEventListener('click', async event => {
    const button = event.target.closest('button[data-page]');
    if (!button || button.disabled) return;
    const previousPage = currentPage;
    currentPage = Number(button.dataset.page);
    try {
      window.addEventListener('pageshow',event=>{if(event.persisted){favoritesOnly=false;$('#favorites-only').setAttribute('aria-pressed','false');updateFilters();}});
  await render();
      $('#products').tabIndex = -1;
      $('#products').focus({ preventScroll: true });
      $('#products').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) { currentPage = previousPage; fail(error); }
  });
  document.addEventListener('click',event=>{const button=event.target.closest('[data-clear-filter]');if(button){document.querySelector('#'+button.dataset.clearFilter).value='';updateFilters();}});
  await render();
  if (params.get("buscar") === "1") $("#search").focus();
}
