import { cartRow, drawerRow } from './cart-row.js';
import { couponForm, shippingProgress, orderSummary } from './purchase.js';
import { money, escape as e } from './format.js';

function quoteStatus(amounts) {
  return '<p role="status">' + e(amounts.error) + '</p><button type="button" class="text-button" data-quote-retry>Reintentar cotización</button>';
}
export function cartView(rows, amounts, coupon) {
  return `<div class="bag-layout">
    <div>
      ${amounts.error ? '' : shippingProgress(amounts.subtotal)}
      ${rows.map(cartRow).join('')}
      <button class="text-button" data-clear>Vaciar bolsa</button><br>
      <a class="text-button" href="catalogo.html">← SEGUIR EXPLORANDO EL DROP</a>
    </div>
    <aside>
      ${couponForm(coupon)}
      <div class="order-summary"><h2>BUENA ELECCIÓN.</h2>
        ${amounts.error ? quoteStatus(amounts) : rows.every(row => row.valid) ? orderSummary(rows, amounts, true) : '<p>Corrige las prendas sin stock de tu bolsa para continuar.</p><a class="button" href="catalogo.html">VOLVER AL CATÁLOGO</a>'}
      </div>
      <div class="bag-policies"><p>30 DÍAS PARA CAMBIAR DE IDEA.</p>
        <p>Consulta condiciones de entrega. <a href="ayuda.html#envios">Ver condiciones de envío y devolución.</a></p>
      </div>
    </aside>
  </div>`;
}

function drawerSummary(amounts, valid) {
  if (amounts.error) return quoteStatus(amounts);
  return `<div class="drawer-summary">
    <p><span>Subtotal${amounts.discount ? ' con descuentos' : ''}</span><strong>${money(amounts.subtotal)}</strong></p>
    ${amounts.couponDiscount ? `<p class="drawer-discount"><span>${e(amounts.coupon)}</span><span>−${money(amounts.couponDiscount)}</span></p>` : ''}
    <p><span>Envío</span><span>${amounts.shipping ? money(amounts.shipping) : 'Gratis'}</span></p>
    <p class="drawer-total"><span>Total</span><strong data-drawer-total="${amounts.total}">${money(amounts.total)}</strong></p>
    ${valid ? '<a class="button dark" href="carrito.html">VER MI BOLSA →</a>' : '<p class="field-error">Corrige las prendas sin stock antes de continuar.</p><a class="drawer-bag-link" href="carrito.html">Revisar mi bolsa →</a>'}
    <p class="small muted">Revisa tus prendas antes de elegir entrega y pago.</p>
    <p class="small muted">Precios con IVA incluido · Pedido pendiente de pago</p>
  </div>`;
}

export function drawerView(rows, amounts, coupon) {
  if (!rows.length) return `<div class="drawer-empty">
    <span aria-hidden="true">↗</span><h3>ESPACIO PARA TU PRÓXIMO LOOK.</h3>
    <p>Elige una prenda y empieza a hacerla tuya.</p>
    <a class="button dark" href="catalogo.html">EXPLORAR LA COLECCIÓN</a>
  </div>`;
  return `${shippingProgress(amounts.subtotal)}
    <div class="drawer-items">${rows.map(drawerRow).join('')}</div>
    ${couponForm(coupon, 'drawer')}
    ${drawerSummary(amounts, rows.every(row => row.valid))}`;
}
