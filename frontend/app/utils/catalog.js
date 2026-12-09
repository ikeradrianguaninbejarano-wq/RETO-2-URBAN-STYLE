import { asset } from './routes';
import { api } from './api';
import { API_BASE_URL } from './config';
import { unitPrice } from './pricing';
export const placeholder = asset('assets/img/product-placeholder.svg');
function imageUrl(value) {
  if (typeof value !== 'string') return placeholder;
  if (/^\/uploads\/productos\/[1-9]\d*\/[a-f0-9-]{36}\.webp$/.test(value))
    return new URL(value, API_BASE_URL).href;
  if (/^assets\/img\/[\w./-]+$/.test(value) && !value.includes('..'))
    return asset(value);
  try {
    const url = new URL(value);
    if (
      ['https:', 'http:'].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {
    /* No es una URL válida: se usa la imagen de reemplazo. */
  }
  return placeholder;
}
export function validateProducts(data) {
  const products = data?.data ?? data?.productos;
  if (!Array.isArray(products))
    throw new Error('La API no devolvió un catálogo válido.');
  const ids = new Set();
  return products.map((p) => {
    if (
      !p ||
      !Number.isSafeInteger(p.id) ||
      p.id < 1 ||
      ids.has(p.id) ||
      typeof p.name !== 'string' ||
      !p.name.trim() ||
      typeof p.category !== 'string' ||
      !Number.isSafeInteger(p.price) ||
      p.price < 0 ||
      p.currency !== 'USD' ||
      !Array.isArray(p.variants)
    )
      throw new Error('La API devolvió un producto incorrecto.');
    ids.add(p.id);
    const seen = new Set();
    for (const v of p.variants) {
      const key = JSON.stringify([v?.size, v?.color]);
      if (
        !v ||
        typeof v.size !== 'string' ||
        !v.size ||
        typeof v.color !== 'string' ||
        !v.color ||
        !Number.isSafeInteger(v.stock) ||
        v.stock < 0 ||
        seen.has(key)
      )
        throw new Error('La API devolvió una variante incorrecta.');
      seen.add(key);
    }
    return {
      ...p,
      description: p.description ?? '',
      badge: p.badge ?? '',
      image: imageUrl(p.image),
      gallery: (p.gallery || []).map(imageUrl),
      discountPercent: 0,
    };
  });
}
let catalogPromise;
export async function loadProductPage({ page = 1, limit = 10 } = {}) {
  const result = await api.get(`/productos?page=${page}&limit=${limit}`);
  const data = validateProducts(result),
    pagination = result.pagination;
  if (
    !pagination ||
    pagination.page !== page ||
    pagination.limit !== limit ||
    !Number.isSafeInteger(pagination.total) ||
    pagination.total < 0 ||
    pagination.totalPages !== Math.ceil(pagination.total / limit) ||
    data.length > limit
  ) {
    throw new Error('La API no devolvió paginación válida.');
  }
  return { data, pagination };
}
export function paginateProducts(products, page = 1, limit = 10) {
  const totalPages = Math.ceil(products.length / limit);
  const current = Math.min(Math.max(1, page), Math.max(1, totalPages));
  return {
    data: products.slice((current - 1) * limit, current * limit),
    pagination: { page: current, limit, total: products.length, totalPages },
  };
}
// Caché en memoria del catálogo. `refresh` fuerza la recarga (p. ej. el checkout necesita
// el stock actual); `maxAge` (ms) recarga solo si la copia es más antigua.
let catalogLoadedAt = 0;
export async function loadProducts({
  refresh = false,
  maxAge = Infinity,
} = {}) {
  if (refresh || Date.now() - catalogLoadedAt > maxAge) catalogPromise = null;
  if (!catalogPromise)
    catalogPromise = (async () => {
      catalogLoadedAt = Date.now();
      const products = [],
        ids = new Set();
      for (let page = 1; ; page++) {
        const result = await api.get('/productos?page=' + page + '&limit=100');
        const rows = validateProducts(result);
        for (const p of rows) {
          if (ids.has(p.id))
            throw new Error('La API repitió un producto entre páginas.');
          ids.add(p.id);
          products.push(p);
        }
        const pages = result.pagination?.totalPages;
        if (!Number.isInteger(pages) || pages < 0)
          throw new Error('La API no devolvió paginación válida.');
        if (page >= pages) return products;
        if (!rows.length || page >= 10000)
          throw new Error('La paginación del catálogo no pudo completarse.');
      }
    })().catch((error) => {
      catalogPromise = null;
      throw error;
    });
  return catalogPromise;
}
export async function loadProduct(id) {
  return validateProducts({
    data: [await api.get('/productos/' + encodeURIComponent(id))],
  })[0];
}
export async function loadCategories() {
  const rows = await api.get('/categorias');
  if (
    !Array.isArray(rows) ||
    rows.some(
      (row) =>
        !Number.isSafeInteger(row.codCategoria) ||
        row.codCategoria < 1 ||
        typeof row.nombre !== 'string',
    )
  ) {
    throw new Error(
      'La API no devolvió categorías válidas para gestionar productos.',
    );
  }
  return rows.map((row) => ({ id: row.codCategoria, name: row.nombre }));
}
export async function loadManagedProducts() {
  const products = await loadProducts({ refresh: true });
  if (
    products.some(
      (product) =>
        !Number.isSafeInteger(product.basePrice) || product.basePrice < 0,
    )
  ) {
    throw new Error(
      'La API no devolvió el precio base requerido para editar productos.',
    );
  }
  return products;
}
function validateManagedProduct(input, creating = false) {
  if (
    !input ||
    typeof input.name !== 'string' ||
    input.name.trim().length < 2 ||
    typeof input.description !== 'string' ||
    !Number.isSafeInteger(input.price) ||
    input.price < 0 ||
    (creating &&
      (!Number.isSafeInteger(input.categoryId) ||
        input.categoryId < 1 ||
        !Number.isSafeInteger(input.brandId) ||
        input.brandId < 1))
  ) {
    throw new Error(
      'Revisa el nombre, precio base y datos requeridos del producto.',
    );
  }
}
export async function createManagedProduct(input) {
  validateManagedProduct(input, true);
  return api.post('/gestion/productos', input);
}
export async function updateManagedProduct(id, input) {
  if (!Number.isSafeInteger(id) || id < 1)
    throw new Error('El identificador del producto no es válido.');
  validateManagedProduct(input);
  return api.patch('/gestion/productos/' + id, input);
}
export async function deactivateManagedProduct(id) {
  if (!Number.isSafeInteger(id) || id < 1)
    throw new Error('El identificador del producto no es válido.');
  return api.delete('/gestion/productos/' + id);
}

export async function uploadManagedProductImage(
  id,
  file,
  alt,
  principal = false,
) {
  if (!Number.isSafeInteger(id) || id < 1)
    throw new Error('Producto inválido.');
  if (
    !file ||
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  ) {
    throw new Error('Selecciona una imagen JPEG, PNG o WebP de hasta 5 MB.');
  }
  if (typeof alt !== 'string' || !alt.trim() || alt.trim().length > 200)
    throw new Error('Describe la imagen en un máximo de 200 caracteres.');
  const query = new URLSearchParams({
    alt: alt.trim(),
    principal: String(principal),
  });
  const result = await api.upload(
    `/gestion/productos/${id}/imagenes?${query}`,
    file,
  );
  catalogPromise = null;
  return result;
}

export const normalize = (value) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').trim();

export function filterProducts(
  products,
  {
    search = '',
    category = '',
    size = '',
    color = '',
    price = '',
    sort = 'selection',
    favorites = null,
  } = {},
) {
  const terms = normalize(search).split(/\s+/).filter(Boolean);
  const rows = products.filter(
    (p) =>
      (!category || p.category === category) &&
      terms.every((t) =>
        normalize(`${p.name} ${p.category} ${p.description}`).includes(t),
      ) &&
      (!(size || color) ||
        p.variants.some(
          (v) =>
            v.stock > 0 &&
            (!size || v.size === size) &&
            (!color || v.color === color),
        )) &&
      (!price || unitPrice(p) <= Number(price)) &&
      (!favorites || favorites.includes(p.id)),
  );
  if (sort === 'low') rows.sort((a, b) => unitPrice(a) - unitPrice(b));
  if (sort === 'high') rows.sort((a, b) => unitPrice(b) - unitPrice(a));
  if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return rows;
}
