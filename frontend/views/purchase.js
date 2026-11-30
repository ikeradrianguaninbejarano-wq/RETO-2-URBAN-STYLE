import { money, escape as e } from './format.js';
import { unitPrice } from '../models/pricing.js';
import { icon } from './product.js';

export function shippingProgress(subtotal, empty = false) {
  const remaining = Math.max(0, 10000 - subtotal);
  const progress = Math.min(100, Math.max(0, subtotal / 100));
  const message = empty ? 'Tu próximo look empieza con una prenda.' : remaining
    ? `Te faltan ${money(remaining)} para el envío gratis.` : '¡Envío gratis desbloqueado!';
  return `<div class="shipping-progress ${remaining === 0 && !empty ? 'unlocked' : ''}">
    <p><span aria-hidden="true">↗</span> ${message}</p>
    <div role="progressbar" aria-label="Avance hacia el envío gratuito" aria-valuemin="0"
      aria-valuemax="100" aria-valuenow="${progress}" aria-valuetext="${e(message)}">
      <span style="width:${progress}%"></span>
    </div>
    <small>Gratis desde 100 USD después de descuentos.</small>
  </div>`;
}

export function couponForm(code, prefix = 'bag') {
  return `<div class="coupon-box">
    <form data-coupon-form novalidate>
      <label for="${prefix}-coupon">¿TIENES UN CUPÓN?</label>
      <p class="small">Introduce un código vigente de la tienda.</p>
      <div class="coupon-controls">
        <input id="${prefix}-coupon" name="coupon" value="${e(code)}" placeholder="Escribe tu código"
          maxlength="30" autocapitalize="characters" spellcheck="false"
          aria-describedby="${prefix}-coupon-error" aria-invalid="false">
        <button class="button secondary" type="submit">Aplicar</button>
      </div>
      <p class="field-error" id="${prefix}-coupon-error" role="status" hidden></p>
    </form>
    ${code ? `<p class="coupon-applied">${e(code)} aplicado <button type="button" data-remove-coupon>Quitar cupón</button></p>` : ''}
  </div>`;
}

function summaryLine(label, value, className = '') {
  return `<p class="summary-line ${className}"><span>${e(label)}</span><span>${value}</span></p>`;
}

function summaryItems(rows, amounts) {
  return `<ul>${rows.map(row => `<li>${e(row.p.name)} · ${e(row.size)} / ${e(row.color)} × ${row.quantity}<br>${money(amounts.items?.find(item => item.id === row.id && item.size === row.size && item.color === row.color)?.lineTotal ?? unitPrice(row.p) * row.quantity)}</li>`).join('')}</ul>`;
}

export function orderSummary(rows, amounts, action = false, deliveryMode = 'ENVIO') {
  return `<p class="eyebrow">RESUMEN / ${rows.reduce((n, row) => n + row.quantity, 0)} PRENDAS</p>
    ${action ? '' : summaryItems(rows, amounts)}
    ${summaryLine('Subtotal con IVA, antes de descuentos', money(amounts.originalSubtotal))}
    ${Number.isSafeInteger(amounts.tax) ? summaryLine('IVA incluido (informativo)', money(amounts.tax)) : ''}
    ${amounts.productDiscount ? summaryLine('Descuento de productos', `−${money(amounts.productDiscount)}`, 'discount-line') : ''}
    ${amounts.couponDiscount ? summaryLine(`Cupón ${amounts.coupon}`, `−${money(amounts.couponDiscount)}`, 'discount-line') : ''}
    ${amounts.discount ? summaryLine('Subtotal con descuentos', money(amounts.subtotal)) : ''}
    <p class="summary-line"><span>${deliveryMode === 'RETIRO' ? 'Retiro en tienda' : 'Envío'}</span>
      <span class="${amounts.shipping === 0 ? 'shipping-free' : ''}">${amounts.shipping === 0 ? 'GRATUITO' : money(amounts.shipping)}</span>
    </p>
    <p class="small">${deliveryMode === 'RETIRO' ? 'Retiro en tienda sin costo de envío.' : 'Envío gratis desde 100 USD después de descuentos. Por debajo: 5 USD.'}</p>
    <p class="summary-line total-line"><span>Total</span><span data-order-total="${amounts.total}">${money(amounts.total)}</span></p>
    <p class="small">Precios con IVA incluido (15 %). Cotización calculada por la tienda.</p>
    ${action ? `<a class="button" href="checkout.html">FINALIZAR COMPRA ${icon('81003')}</a>` : ''}
    <p class="summary-lock">${icon('d5407')} Pedido pendiente de pago; sin reserva de stock</p>`;
}

function receiptItems(result) {
  return `<ul>${result.items.map(row => `<li>${e(row.name)} · ${e(row.size)} / ${e(row.color)} × ${row.quantity} — ${money(row.lineTotal ?? row.price * row.quantity, result.currency)}</li>`).join('')}</ul>`;
}

export function receipt(result) {
  const date = new Date(result.created_at).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' });
  return `<div class="receipt">
    <h2>PEDIDO REGISTRADO.</h2>
    <p>Estado: ${e(result.status)}. Pago: ${e(result.paymentStatus || 'PENDIENTE')}.</p>${result.demoPayment?`<p><strong>Estado del pago</strong> · ${e(result.demoPayment.status)} · ${e(result.demoPayment.reference)}</p>`:''}
    ${result.paymentMethod ? `<p>Método elegido: ${e(result.paymentMethod.name === 'TRANSFERENCIA' ? 'Transferencia bancaria' : result.paymentMethod.name === 'EFECTIVO' ? 'Efectivo al retirar en tienda' : result.paymentMethod.name)}.</p>` : ''}
    <p>${result.status==='PENDIENTE'?'El pedido pendiente no reserva existencias ni confirma el pago.':result.status==='CONFIRMADA'?'Pedido confirmado. Consulta el seguimiento de entrega desde Mi cuenta.':'Consulta el estado de tu pedido desde Mi cuenta.'}</p>
    <p>Fecha: ${e(date)} (hora de Ecuador continental)</p>
    <p>Guarda este código privado para consultar tu pedido en la tienda:</p>
    <code>${e(result.token)}</code>
    ${receiptItems(result)}
    <p>Subtotal sin descuentos: ${money(result.originalSubtotal ?? result.subtotal, result.currency)}</p>
    ${result.discount ? `<p>Descuento aplicado: −${money(result.discount, result.currency)}</p>` : ''}
    ${result.coupon ? `<p>Cupón aplicado: ${e(result.coupon)} · Ahorro: ${money(result.couponDiscount, result.currency)}</p>` : ''}
    <p>Envío: ${money(result.shipping, result.currency)}</p>
    <p class="total">Total: ${money(result.total, result.currency)}</p>
  </div>`;
}
