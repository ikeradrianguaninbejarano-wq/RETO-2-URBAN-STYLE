import {initializeCards} from './cards.js';
import {paymentDetails} from '../models/cards.js';
import {discardCheckout} from '../models/checkout-continuation.js';
import { loadProducts } from '../models/catalog.js';
import { saveOrder, pendingOrderCode } from '../models/orders.js';
import { paymentMethods } from '../models/checkout.js';
import { readCart, readCoupon, readSession, writeSession, removeSession } from '../models/storage.js';
import { priceCart } from '../models/cart.js';
import { quotePurchase } from '../models/pricing.js';
import { orderSummary } from '../views/purchase.js';
import { checkoutView, checkoutReview, purchaseComplete } from '../views/checkout.js';
import { invalidCheckout } from '../views/states.js';
import { save } from './cart-state.js';
import { connectValidation, showApiErrors } from './validation.js';
import { $, feedback, fail } from './ui.js';
import { payDemo } from '../models/demo-payment.js';
import { requireSession, openOrderReceipt } from './auth.js';
import { accountKey, session } from '../models/session.js';
import { issueInvoice } from '../models/business.js';

export async function checkout() {
  const user = await requireSession('checkout.html'); if (!user) return;
  const [products, methods] = await Promise.all([loadProducts({ refresh: true }), paymentMethods()]);
  const root = $('#checkout-root'); root.innerHTML = checkoutView(methods);
  await initializeCards($('#card-wallet-root'));
  const form = $('#checkout'), submit = form.querySelector('[type="submit"]'), validate = connectValidation(form);
  const draftKey = accountKey('urban-checkout-draft', user.id), fields = ['name', 'email', 'address', 'phone', 'identification'];
  const draft = readSession(draftKey, {});
  for (const name of fields) if (typeof draft[name] === 'string') form.elements[name].value = draft[name];
  form.elements.name.value ||= [user.name, user.lastName].filter(Boolean).join(' ');
  form.elements.identification.value ||= user.identification || '';
  form.elements.email.value = user.email; form.elements.phone.value ||= user.phone || '';
  for (const input of form.querySelectorAll('[name="paymentMethodId"]')) input.checked = Number(input.value) === Number(draft.paymentMethodId);
  let step = 0, revision = 0, quoted = '', busy = false, completed = false, timer;
  let paymentValidationError = false;
  const selectedMethod = () => methods.find(method => method.codMetodoPago === Number(form.querySelector('[name="paymentMethodId"]:checked')?.value));
  const customer = () => ({ name: form.elements.name.value.trim(), email: form.elements.email.value.trim().toLowerCase(), phone: form.elements.phone.value.trim(), deliveryMode: 'ENVIO', identification: form.elements.identification.value.trim(), address: form.elements.address.value.trim(), paymentMethodId: selectedMethod()?.codMetodoPago, consent: form.elements.consent.checked });
  const signature = () => JSON.stringify({ items: readCart(), coupon: readCoupon(), email: customer().email, deliveryMode: customer().deliveryMode });
  function deliveryState() {
    form.elements.address.disabled = step !== 0;
    $('#demo-card-options').hidden = selectedMethod()?.nombre !== 'TARJETA';
    $('#transfer-bank-options').hidden = selectedMethod()?.nombre !== 'TRANSFERENCIA';
  }
  function showStep(next) {
    step = next;
    for (const panel of form.querySelectorAll('[data-checkout-panel]')) { const visible = Number(panel.dataset.checkoutPanel) === step; panel.hidden = !visible; panel.disabled = !visible; }
    for (const control of root.querySelectorAll('[data-checkout-step]')) {
      const index = Number(control.dataset.checkoutStep); control.disabled = index > step;
      if (index === step) control.setAttribute('aria-current','step'); else control.removeAttribute('aria-current');
    }
    deliveryState();
    if (step === 2) $('#checkout-review').innerHTML = checkoutReview(customer(), selectedMethod());
    const legend = form.querySelector(`[data-checkout-panel="${step}"] legend`); legend.setAttribute('tabindex','-1'); legend.focus();
  }
  function validStep() {
    if (step === 0) {
      const names = ['name','email','phone','address','identification'];
      return validate(names) && names.every(name => form.elements[name].reportValidity());
    }
    if (step === 1 && !selectedMethod()) { feedback('Selecciona un método de pago para continuar.',true); form.querySelector('[name="paymentMethodId"]:not(:disabled)')?.focus(); return false; }
    if(step===1){try{paymentDetails(form,selectedMethod()?.nombre);paymentValidationError=false;}catch(error){paymentValidationError=true;feedback(error.message,true);return false;}}
    return true;
  }
  async function render() {
    if (completed || busy) return;
    const current = ++revision, snapshot = signature(); quoted = ''; submit.disabled = true;
    const rows = priceCart(readCart(), products);
    if (!rows.length || rows.some(row => !row.valid)) { $('#summary').innerHTML = invalidCheckout(); return; }
    $('#summary').textContent = 'Actualizando tu compra…'; $('#summary').setAttribute('aria-busy','true');
    try {
      const amounts = await quotePurchase(readCart(), readCoupon(), { deliveryMode: customer().deliveryMode, ...(customer().email ? { email: customer().email } : {}) });
      if (current !== revision || snapshot !== signature()) return;
      $('#summary').innerHTML = orderSummary(rows, amounts, false, customer().deliveryMode); quoted = snapshot; submit.disabled = false;
    } catch (error) { if (current === revision) { $('#summary').textContent = error.message; fail(error); } }
    finally { if (current === revision) $('#summary').setAttribute('aria-busy','false'); }
  }
  root.addEventListener('click', event => {
    const receiptLink=event.target.closest('[data-confirmed-order]');if(receiptLink){event.preventDefault();openOrderReceipt(receiptLink.dataset.confirmedOrder);return;}
    const control = event.target.closest('button'); if (!control || busy || completed) return;
    if (control.hasAttribute('data-checkout-next') && validStep()) showStep(Math.min(2,step+1));
    if (control.hasAttribute('data-checkout-back')) showStep(Math.max(0,step-1));
    if (control.dataset.checkoutStep !== undefined && Number(control.dataset.checkoutStep) <= step) showStep(Number(control.dataset.checkoutStep));
    if (control.dataset.reviewEdit !== undefined) showStep(Number(control.dataset.reviewEdit));
  });
  form.addEventListener('input', event => {
    if(event.target.name==='paymentMethodId')deliveryState();
    if(paymentValidationError && ['cardId','cardSecurityCode','transferReference','transferAcknowledged'].includes(event.target.name)){
      try{paymentDetails(form,selectedMethod()?.nombre);paymentValidationError=false;feedback('Datos de pago completos. Puedes revisar tu pedido.');}catch{ /* Wait until all payment fields are complete. */ }
    }
    writeSession(draftKey, { ...Object.fromEntries(fields.map(name=>[name,form.elements[name].value])), paymentMethodId: selectedMethod()?.codMetodoPago });
    if (['email','deliveryMode'].includes(event.target.name)) { deliveryState(); quoted='';submit.disabled=true;revision++;clearTimeout(timer);timer=setTimeout(render,250); }
  });
  const changed = () => { quoted='';submit.disabled=true;render(); };
  window.addEventListener('urban-cart-changed',changed); window.addEventListener('urban-pricing-changed',changed);
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (busy || completed) return;
    if (step !== 2) { if (validStep()) showStep(step+1); return; }
    if (session()?.user.id !== user.id) { fail(new Error('La cuenta cambió. Recarga antes de confirmar el pedido.')); return; }
    if (!selectedMethod()) { showStep(1); return; }
    if (!form.elements.consent.checked) { form.elements.consent.reportValidity(); return; }
    if (!quoted || quoted !== signature()) { await render(); feedback('Revisa los importes actualizados antes de confirmar.'); return; }
    let details;try{details=paymentDetails(form,selectedMethod()?.nombre);}catch(error){showStep(1);fail(error);return;}
    busy=true;submit.disabled=true;form.setAttribute('aria-busy','true');
    const items=readCart(), data=customer(), coupon=readCoupon(), methodName=selectedMethod()?.nombre, instrument=methodName==='TRANSFERENCIA'?'demo_transfer':'demo_approved';
    try {
      let result=await saveOrder(items,coupon,data), paymentError='';
      if(['TARJETA','TRANSFERENCIA'].includes(methodName)){try{const payment=await payDemo(result.token,instrument,details);result=payment.order;}catch(error){paymentError='Pedido guardado. '+error.message+' Puedes consultar o reintentar el pago desde Mi pedido.';}}
      if(result.paymentStatus==='PAGADO'){
        try{await issueInvoice(result.token,data.identification);}
        catch{paymentError='Tu compra está confirmada. Abre Ver mi pedido para obtener tu factura.';}
      }
      completed=true;clearTimeout(timer);removeSession(draftKey);discardCheckout();
      if (JSON.stringify(readCart()) === JSON.stringify(items)) { try { save([]); } catch { feedback('Tu pedido está guardado. No se pudo vaciar la bolsa.'); } }
      root.innerHTML=purchaseComplete(result); const title=root.querySelector('h1');title.setAttribute('tabindex','-1');title.focus();feedback(paymentError||(result.paymentStatus==='PAGADO'?'Pedido exitoso. Pago exitoso. Tu factura está disponible desde Mi pedido.':'Pedido registrado. Puedes seguirlo desde Mi cuenta.'),Boolean(paymentError));
    } catch (error) {
      const deliveryFields=['name','email','phone','address','identification'];
      const deliveryError=error.detalles?.some(detail=>deliveryFields.includes(detail.campo));
      if(deliveryError)showStep(0);
      const readable=error.status===409 && /modelo V4/.test(error.message)
        ? new Error('No se pudo registrar el pedido porque hay datos en conflicto. Tu bolsa y datos se conservan. Revisa tu identificación o inténtalo de nuevo.')
        : error;
      fail(readable); const code=pendingOrderCode(); if(code)feedback(readable.message+' Conservamos tu referencia para consultar o reintentar el mismo pedido.',true);
      showApiErrors(form,error);
    } finally { busy=false;if(!completed){form.setAttribute('aria-busy','false');submit.disabled=!quoted||quoted!==signature();} }
  });
  deliveryState(); await render();
}
