import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn, get } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import Icon from 'frontend/components/ui/icon';
import ProductCard from 'frontend/components/tienda/product-card';
import PaginationNav from 'frontend/components/ui/pagination-nav';
import eq from 'frontend/helpers/eq';
import {
  filterProducts,
  paginateProducts,
  loadProductPage,
} from 'frontend/utils/catalog';
import { readSession, writeSession } from 'frontend/utils/storage';

// Nombre del parámetro en la URL -> filtro.
export const FILTERS = Object.freeze({
  q: 'search',
  categoria: 'category',
  talla: 'size',
  color: 'color',
  precio: 'price',
  orden: 'sort',
});
const EMPTY = {
  q: '',
  categoria: '',
  talla: '',
  color: '',
  precio: '',
  orden: 'selection',
};
const PRICES = [
  ['4000', 'Hasta 40 USD'],
  ['8000', 'Hasta 80 USD'],
];
const SORTS = [
  ['selection', 'Ordenar: destacados'],
  ['low', 'Menor precio'],
  ['high', 'Mayor precio'],
  ['name', 'Nombre'],
];
const unique = (values) => [...new Set(values)];

// Colección con categorías, búsqueda, filtros por talla/color/precio, orden, favoritos
// y paginación (en el catálogo). Se usa en Inicio y en Catálogo.
export default class CatalogBrowser extends Component {
  @service favorites;
  @service feedback;
  @service session;
  @service router;
  @tracked values = this.initialValues();
  @tracked page = this.args.page || 1;
  @tracked favoritesOnly = false;
  @tracked result = null;
  @tracked busy = true;
  #version = 0;
  #scrollAfterLoad = false;

  initialValues() {
    const given = this.args.values || {};
    const hasUrlFilters = Object.keys(FILTERS).some((key) => given[key]);
    const saved = readSession('urban-catalog-filters', {}).values || {};
    const source = hasUrlFilters ? given : saved;
    const values = { ...EMPTY };
    for (const key of Object.keys(FILTERS))
      if (typeof source[key] === 'string' && source[key])
        values[key] = source[key];
    return values;
  }

  get products() {
    return this.args.products;
  }

  get categories() {
    const counts = new Map([['', this.products.length]]);
    for (const p of this.products)
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return [...counts].map(([value, count]) => ({
      value,
      label: `${value || 'Todo'} (${count})`,
    }));
  }

  get sizes() {
    return unique(this.products.flatMap((p) => p.variants.map((v) => v.size)));
  }

  // Los colores dependen de la talla (y categoría) elegidas y del stock.
  get colors() {
    const { talla, categoria } = this.values;
    if (!talla) return [];
    return unique(
      this.products
        .filter((p) => !categoria || p.category === categoria)
        .flatMap((p) => p.variants)
        .filter((v) => v.size === talla && v.stock > 0)
        .map((v) => v.color),
    );
  }

  get prices() {
    return PRICES;
  }

  get sorts() {
    return SORTS;
  }

  get rows() {
    const v = this.values;
    return filterProducts(this.products, {
      search: v.q,
      category: v.categoria,
      size: v.talla,
      color: v.color,
      price: v.precio,
      sort: v.orden,
      favorites: this.favoritesOnly ? this.favorites.ids : null,
    });
  }

  get unfiltered() {
    const v = this.values;
    return (
      !this.favoritesOnly &&
      !['q', 'categoria', 'talla', 'color', 'precio'].some((key) =>
        v[key].trim(),
      ) &&
      v.orden === 'selection'
    );
  }

  get visible() {
    return this.args.paginated ? (this.result?.data ?? []) : this.rows;
  }

  get total() {
    return this.args.paginated
      ? (this.result?.pagination.total ?? 0)
      : this.rows.length;
  }

  get countText() {
    return this.result || !this.args.paginated
      ? `${this.total} productos`
      : 'Consultando productos…';
  }

  get resultsEnd() {
    if (!this.args.paginated)
      return `Has visto ${this.rows.length} de los ${this.products.length} productos del drop.`;
    const p = this.result?.pagination;
    if (!p) return 'Consultando productos…';
    if (!p.total) return 'No hay productos para estos filtros.';
    const from = (p.page - 1) * 10 + 1;
    return `Mostrando ${from}–${from + this.visible.length - 1} de ${p.total} productos · Página ${p.page} de ${p.totalPages}.`;
  }

  get chips() {
    const labels = {
      q: this.values.q,
      categoria: this.values.categoria,
      talla: this.values.talla,
      color: this.values.color,
      precio: PRICES.find(([value]) => value === this.values.precio)?.[1],
    };
    return Object.entries(labels)
      .filter(([key]) => this.values[key])
      .map(([key, label]) => ({ key, label }));
  }

  // Carga la página (del servidor si no hay filtros) cada vez que cambian filtros o página.
  load = modifier((element, [values, page, favoritesOnly, ids]) => {
    Promise.resolve([values, page, favoritesOnly, ids]).then(() =>
      this.render(),
    );
  });

  async render() {
    const version = ++this.#version;
    let result = paginateProducts(this.rows, this.page, 10);
    if (this.args.paginated && this.unfiltered) {
      this.busy = true;
      try {
        result = await loadProductPage({
          page: result.pagination.page,
          limit: 10,
        });
      } catch (error) {
        if (version === this.#version) {
          this.busy = false;
          this.feedback.fail(error);
        }
        return;
      }
    }
    if (version !== this.#version) return;
    this.result = result;
    this.busy = false;
    if (result.pagination.page !== this.page)
      this.page = result.pagination.page;
    writeSession('urban-catalog-filters', {
      values: this.values,
      updatedAt: new Date().toISOString(),
    });
    this.args.onChange?.(this.values, this.page);
    if (this.#scrollAfterLoad) {
      this.#scrollAfterLoad = false;
      requestAnimationFrame(() => this.scrollToProducts());
    }
  }

  update(changes) {
    const values = { ...this.values, ...changes };
    if ('talla' in changes || 'categoria' in changes) {
      // El color elegido debe existir en la nueva talla/categoría.
      this.values = values;
      if (!this.colors.includes(values.color)) values.color = '';
    }
    this.values = values;
    this.page = 1;
  }

  @action change(key, event) {
    this.update({ [key]: event.target.value });
  }

  @action search(event) {
    event.preventDefault();
    this.update({ q: new FormData(event.target).get('q') || '' });
  }

  @action category(value) {
    this.update({ categoria: value });
  }

  @action reset(event) {
    event.preventDefault();
    this.favoritesOnly = false;
    this.values = { ...EMPTY };
    this.page = 1;
  }

  @action clearFilter(key) {
    this.update({ [key]: '' });
  }

  @action toggleFavorites() {
    if (!this.session.isAuthenticated) {
      this.feedback.show('Inicia sesión para ver tus favoritos.', true);
      this.router.transitionTo('cliente.login', {
        queryParams: { return: 'catalogo' },
      });
      return;
    }
    this.favoritesOnly = !this.favoritesOnly;
    this.page = 1;
  }

  // El desplazamiento se hace cuando la nueva página ya está cargada (ver render).
  @action goTo(page) {
    this.#scrollAfterLoad = true;
    this.page = page;
  }

  scrollToProducts() {
    const list = document.getElementById('products');
    if (!list) return;
    list.focus({ preventScroll: true });
    window.scrollTo({
      top: Math.max(
        0,
        list.getBoundingClientRect().top + window.scrollY - stickyOffset() - 12,
      ),
      behavior: 'smooth',
    });
  }

  focusSearch = modifier((element) => {
    if (this.args.focusSearch) element.focus();
  });

  <template>
    <section
      class="collection section wrap"
      aria-labelledby="collection-title"
      {{this.load this.values this.page this.favoritesOnly this.favorites.ids}}
    >
      <div class="collection-intro">
        <div class="meta"><span>DROP 04 / SIN REGLAS</span><span
            id="count"
            role="status"
          >{{this.countText}}</span></div>
        {{#if @paginated}}
          <h1 id="collection-title">{{@title}}</h1>
        {{else}}
          <h2 id="collection-title">{{@title}}</h2>
        {{/if}}
        <p class="muted">{{@description}}</p>
      </div>
      <form
        id="filters"
        role="search"
        aria-label="Filtrar colección"
        {{on "submit" this.search}}
        {{on "reset" this.reset}}
      >
        <div
          id="category-tabs"
          class="category-tabs"
          role="group"
          aria-label="Categorías"
        >
          {{#each this.categories as |c|}}
            <button
              type="button"
              aria-pressed={{if
                (eq c.value this.values.categoria)
                "true"
                "false"
              }}
              {{on "click" (fn this.category c.value)}}
            >{{c.label}}</button>
          {{/each}}
        </div>
        <div class="filter-options">
          <div class="filter-search"><label
              class="visually-hidden"
              for="search"
            >Buscar prendas</label><input
              id="search"
              name="q"
              type="search"
              placeholder="Buscar una prenda"
              maxlength="80"
              value={{this.values.q}}
              {{on "change" (fn this.change "q")}}
              {{this.focusSearch}}
            /><button
              class="icon-button"
              type="submit"
              aria-label="Buscar"
            ><Icon @name="80385" /></button></div>
          <label class="visually-hidden" for="size">Talla</label>
          <select
            id="size"
            name="talla"
            {{on "change" (fn this.change "talla")}}
          >
            <option value="">Talla</option>
            {{#each this.sizes as |size|}}
              <option
                value={{size}}
                selected={{eq size this.values.talla}}
              >{{size}}</option>
            {{/each}}
          </select>
          <label class="visually-hidden" for="color">Color</label>
          <select
            id="color"
            name="color"
            disabled={{if this.values.talla false true}}
            {{on "change" (fn this.change "color")}}
          >
            <option value="">{{if
                this.values.talla
                "Todos los colores"
                "Primero elige talla"
              }}</option>
            {{#each this.colors as |color|}}
              <option
                value={{color}}
                selected={{eq color this.values.color}}
              >{{color}}</option>
            {{/each}}
          </select>
          <label class="visually-hidden" for="price">Precio máximo</label>
          <select
            id="price"
            name="precio"
            {{on "change" (fn this.change "precio")}}
          >
            <option value="">Precio</option>
            {{#each this.prices as |price|}}
              <option
                value={{get price "0"}}
                selected={{eq (get price "0") this.values.precio}}
              >{{get price "1"}}</option>
            {{/each}}
          </select>
          <label class="visually-hidden" for="sort">Ordenar por</label>
          <select
            id="sort"
            name="orden"
            {{on "change" (fn this.change "orden")}}
          >
            {{#each this.sorts as |sort|}}
              <option
                value={{get sort "0"}}
                selected={{eq (get sort "0") this.values.orden}}
              >{{get sort "1"}}</option>
            {{/each}}
          </select>
          <button class="text-button" type="reset">Limpiar filtros</button>
          <button
            class="text-button"
            type="button"
            id="favorites-only"
            aria-pressed={{if this.favoritesOnly "true" "false"}}
            {{on "click" this.toggleFavorites}}
          >Mis favoritos</button>
        </div>
      </form>
      {{#if this.favoritesOnly}}
        <button
          type="button"
          class="favorites-back"
          id="favorites-back"
          {{on "click" this.toggleFavorites}}
        ><svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          ><path d="m12 5-7 7 7 7M5 12h15" /></svg>
          Volver al catálogo</button>
      {{/if}}
      <div id="active-filters">
        {{#if this.chips.length}}
          <div class="ux-filter-chips" aria-label="Filtros seleccionados">
            {{#each this.chips as |chip|}}
              <button
                type="button"
                aria-label="Quitar filtro {{chip.label}}"
                {{on "click" (fn this.clearFilter chip.key)}}
              >{{chip.label}} ×</button>
            {{/each}}
          </div>
        {{/if}}
      </div>
      <div
        id="products"
        class="products"
        tabindex="-1"
        aria-busy={{if this.busy "true" "false"}}
      >
        {{#if this.result}}
          {{#each this.visible key="id" as |product|}}
            <ProductCard @product={{product}} />
          {{else}}
            <div class="empty-state">
              <h2>SIN COINCIDENCIAS.</h2>
              <p>No encontramos prendas con esos filtros. Prueba otra búsqueda o
                pulsa Limpiar filtros.</p>
            </div>
          {{/each}}
        {{else}}
          Cargando la colección…
        {{/if}}
      </div>
      {{#if @paginated}}
        <nav
          id="catalog-pagination"
          class="catalog-pagination"
          aria-label="Páginas del catálogo"
          hidden={{if
            (lessThanTwo this.result.pagination.totalPages)
            true
            false
          }}
        >
          {{#if this.result}}
            <PaginationNav
              @pagination={{this.result.pagination}}
              @onPage={{this.goTo}}
            />
          {{/if}}
        </nav>
      {{/if}}
      <div class="results-end">
        <p id="results-end">{{this.resultsEnd}}</p>
        <p>BUEN ESTILO. SIN ATAJOS. ↗</p>
        {{#unless @paginated}}
          <LinkTo @route="catalogo">Ver toda la colección →</LinkTo>
        {{/unless}}
      </div>
    </section>
  </template>
}

function lessThanTwo(value) {
  return !value || value < 2;
}

// Altura de los elementos fijos/pegajosos arriba (cabecera y aviso) para no tapar la grilla.
function stickyOffset() {
  return [...document.querySelectorAll('header, #feedback')]
    .filter((element) =>
      ['fixed', 'sticky'].includes(getComputedStyle(element).position),
    )
    .reduce((sum, element) => sum + element.getBoundingClientRect().height, 0);
}
