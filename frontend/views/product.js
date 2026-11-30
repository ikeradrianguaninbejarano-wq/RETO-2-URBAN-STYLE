import { variantSelector } from './variant-selection.js';
import { money, escape as e } from './format.js';
import { unitPrice } from '../models/pricing.js';

export function priceLabel(product) {
  return product.discountPercent
    ? `<span class="sale-price"><del aria-label="Precio anterior">${money(product.price, product.currency)}</del> <strong>${money(unitPrice(product), product.currency)}</strong></span>`
    : money(product.price, product.currency);
}

export const icon = name => `<img class="icon" src="assets/img/${e(name)}.svg" alt="">`;

function cardImage(product, favorites) {
  return `<div class="product-image">
    <a href="producto.html?id=${product.id}"><img class="product-photo" src="${e(product.image)}" alt="${e(product.name)}" width="620" height="752" loading="lazy"></a>
    <span class="badge">${e(product.badge)}${product.discountPercent ? ` · −${product.discountPercent}%` : ''}</span>
    <button class="icon-button favorite" data-favorite="${product.id}" aria-pressed="${favorites.includes(product.id)}" aria-label="Guardar ${e(product.name)} en favoritos">${icon('76c96')}</button>
    <button class="quick-view-button" type="button" data-quick-view="${product.id}" aria-label="Vista rápida de ${e(product.name)}">VISTA RÁPIDA <span aria-hidden="true">↗</span></button>
  </div>`;
}

function cardPurchase(product) {
 return `<form class="quick-add" data-quick-add="${product.id}">${variantSelector(product,'card-'+product.id)}<button type="submit" class="button dark" disabled>AGREGAR</button></form>`;
}

export function productCard(product, favorites = []) {
  return `<article class="product-card">
    ${cardImage(product, favorites)}
    <h2><a href="producto.html?id=${product.id}">${e(product.name)}</a></h2>
    <p class="product-meta"><span>${e(product.category)}</span><span>${priceLabel(product)}</span></p>
    <p class="card-description">${e(product.description)}</p>
    ${cardPurchase(product)}
  </article>`;
}

function galleryThumbnail(product, image, index, prefix) {
  const label = index === 0 ? 'vista frontal' : index === 1 ? 'vista posterior' : 'detalle del tejido';
  return `<button type="button" data-gallery-image="${e(image)}" data-gallery-alt="${e(product.name)}, ${label}"
    aria-label="Ver ${label}" aria-pressed="${index === 0}" aria-controls="${prefix}-main-image">
    <img src="${e(image)}" alt="" width="90" height="110" loading="lazy">
  </button>`;
}

export function galleryView(product, prefix = 'detail') {
  const images = [product.image, ...product.gallery];
  return `<div class="interactive-gallery" data-gallery>
    <button class="gallery-zoom-trigger" type="button" data-zoom aria-label="Ampliar imagen de ${e(product.name)}">
      <img id="${prefix}-main-image" class="gallery-main" src="${e(product.image)}" alt="${e(product.name)}, vista frontal" width="700" height="880">
      <span>AMPLIAR <span aria-hidden="true">↗</span></span>
    </button>
    <div class="gallery-thumbs" role="group" aria-label="Fotografías de ${e(product.name)}">
      ${images.map((image, index) => galleryThumbnail(product, image, index, prefix)).join('')}
    </div>
    <p class="gallery-note">${images.length > 1 ? 'ELIGE UNA VISTA · AMPLÍA PARA VER LOS DETALLES' : 'AMPLÍA PARA VER LOS DETALLES'}</p>
  </div>`;
}

export function quickView(product) {
  const available = product.variants.some(variant => variant.stock > 0);
  return `<div class="quick-view-layout">
    <div>${galleryView(product, 'quick')}</div>
    <div class="quick-info">
      <p class="eyebrow">${e(product.category)} / ${e(product.badge)}</p>
      <h2 id="quick-view-title">${e(product.name)}</h2>
      <p class="quick-price">${priceLabel(product)}</p>
      <p class="description">${e(product.description)}</p>
      <form data-quick-add="${product.id}" class="quick-purchase">
        ${variantSelector(product,'quick-'+product.id)}
        <button type="submit" class="button dark" disabled>AGREGAR A MI BOLSA <span aria-hidden="true">↗</span></button>
      </form>
      <a class="quick-detail-link" href="producto.html?id=${product.id}">Ver todos los detalles →</a>
      <p class="small muted">Disponibilidad consultada en la tienda. El carrito no reserva existencias.</p>
    </div>
  </div>`;
}

function detailPurchase(product, initial, specs) {
 return `<form id="add" class="purchase-form">${variantSelector(product,'detail-'+product.id)}<a class="size-guide-link" href="${specs?'#size-guide':'ayuda.html#tallas'}">Guía de tallas ↗</a><div class="quantity-field"><label for="quantity">Cantidad</label><input id="quantity" type="number" value="1" min="1" max="20" required disabled></div><button type="submit" class="button" disabled>AÑADIR A LA BOLSA · ${money(unitPrice(product))}</button></form>`;
}

function sizeGuide(specs, initial) {
  if (!specs) return '<p>Las tallas y el stock disponibles se muestran en el selector. Para dudas sobre el ajuste, <a href="contacto.html">guarda una consulta</a> antes de confirmar.</p>';
  const sizes = [['XS', 58, 66], ['S', 61, 68], ['M', 64, 70], ['L', 67, 72], ['XL', 70, 74]];
  const rows = sizes.map(([size, chest, length]) => `<tr data-size-row="${size}" class="${size === initial.size ? 'selected' : ''}"><th scope="row">${size}</th><td>${chest}</td><td>${length}</td></tr>`).join('');
  return `<p>Medidas de la prenda en plano. Compara con tu sudadera favorita.</p>
    <table>
      <caption class="sr-only">Medidas de referencia de Sudadera Oversize Core</caption>
      <thead><tr><th scope="col">Talla</th><th scope="col">Pecho</th><th scope="col">Largo</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="small">Medidas del diseño Figma. Pueden variar ligeramente; no son una certificación de fabricación.</p>`;
}

function detailSpecs(specs, initial) {
  const features = specs
    ? ['Algodón de alto gramaje y tacto suave.', 'Corte oversize y hombros caídos.', 'Capucha amplia y bolsillo canguro.', 'Puños y bajo acanalados.']
    : ['Una pieza de la colección Sin reglas.', 'Revisa talla, color y disponibilidad antes de añadir.', 'Precio y disponibilidad actualizados desde la tienda.'];
  const care = specs
    ? 'Lavar del revés a 30 °C con colores similares. No usar lejía ni secadora. Secar al aire y planchar a baja temperatura.'
    : 'Sigue las indicaciones de la etiqueta de la prenda. Consulta con la tienda si necesitas más información.';
  return `<section class="product-specs"><div class="wrap spec-layout">
    <div class="construction">
      <h2>EL PESO ESTÁ EN LOS DETALLES.</h2>
      <div><h3>DISEÑADA PARA QUEDARSE</h3><ul>${features.map(feature => `<li>${e(feature)}</li>`).join('')}</ul></div>
      <div><h3>CUÍDALA. LLÉVALA MÁS.</h3><p>${e(care)}</p></div>
    </div>
    <div class="size-guide" id="size-guide"><h3>GUÍA DE TALLAS / ${specs ? 'MEDIDAS EN CM' : 'REFERENCIA'}</h3>${sizeGuide(specs, initial)}</div>
  </div></section>`;
}

export function detailView(product) {
  const available = product.variants.filter(variant => variant.stock > 0);
  const initial = available.find(variant => variant.size === 'M') || available[0] || product.variants[0] || { size: '—', color: '—', stock: 0 };
  const specs = false;
  return `<section class="detail-section section wrap"><div class="detail">
    <div class="gallery">${galleryView(product)}</div>
    <div class="product-info">
      <p class="eyebrow">DROP 04 / SIN REGLAS · ${e(product.badge)}</p>
      <h1>${e(product.name.toUpperCase())}</h1>
      <div>
        <p class="detail-price">${priceLabel(product)}</p>
        ${product.discountPercent ? `<p class="discount-label">${product.discountPercent}% DE DESCUENTO · AHORRAS ${money(product.price - unitPrice(product))}</p>` : ''}
        <p class="small muted">Precio en USD · IVA incluido (15 %)</p>
      </div>
      <p class="description">${e(product.description)}</p>
      ${detailPurchase(product, initial, specs)}
      <div class="purchase-perks">
        <p>${icon('e783a')} Envío gratis a partir de 100 USD.</p>
        <p>${icon('d7a8f')} Devoluciones en 30 días.</p>
        <a href="carrito.html">Ver mi bolsa →</a>
      </div>
    </div>
  </div></section>
  ${detailSpecs(specs, initial)}
  <section class="section wrap recommendations">
    <p class="eyebrow">SIGUE CONSTRUYENDO TU ESTILO</p><h2>COMPLETA EL UNIFORME.</h2>
    <div class="products" id="recommended"></div>
  </section>`;
}
