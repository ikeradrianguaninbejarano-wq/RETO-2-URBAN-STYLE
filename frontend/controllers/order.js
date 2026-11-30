import { payDemo } from '../models/demo-payment.js';
import {paymentDetails} from '../models/cards.js';
import {initializeCards} from './cards.js';
import { demoPaymentForm } from '../views/demo-payment.js';
import { findOrder, pendingOrderCode, cancelOrder } from '../models/orders.js';
import { readSession, removeSession } from '../models/storage.js';
import { receipt } from '../views/purchase.js';
import { lookupPrompt } from '../views/states.js';
import { $, feedback, fail } from './ui.js';
import { requireSession } from './auth.js';
import { orderInvoice,issueInvoice } from '../models/business.js';
import { invoiceView } from '../views/business.js';
import { printDocument } from './print.js';
import { accountKey } from '../models/session.js';
import { printableInvoice, cancelOrderAction, invoiceSection, issueInvoiceForm } from '../views/order-actions.js';
export async function order() {
  if (!await requireSession('pedido.html')) return;
  let currentCode='',currentInvoice=null;
  $('#order').addEventListener('click',event=>{if(event.target.closest('[data-print-invoice]')&&currentInvoice)printDocument(invoiceView(currentInvoice));});
  $('#order').addEventListener('click',async event=>{
    const button=event.target.closest('[data-cancel-order]');if(!button||!window.confirm('¿Cancelar este pedido pendiente de pago?'))return;
    button.disabled=true;try{await cancelOrder(currentCode);await load(currentCode);feedback('Pedido cancelado.');}catch(error){button.disabled=false;fail(error);}
  });
  $('#order').addEventListener('submit',async event=>{
    if(event.target.matches('[data-demo-payment]')){
      event.preventDefault();const form=event.target,button=form.querySelector('button');button.disabled=true;
      try{const method=form.dataset.paymentMethod;const result=await payDemo(currentCode,method==='TRANSFERENCIA'?'demo_transfer':'demo_approved',paymentDetails(form,method));await load(currentCode);feedback(result.status==='APROBADO'?'Pago exitoso.':'No se pudo confirmar el pago.');}
      catch(error){form.querySelector('.form-result').textContent=error.message;}finally{button.disabled=false;}return;
    }
  });
  $('#order').addEventListener('submit',async event=>{
    if(!event.target.matches('[data-invoice-form]'))return;
    event.preventDefault();const form=event.target;if(!form.reportValidity())return;
    const button=form.querySelector('button');button.disabled=true;
    try{currentInvoice=await issueInvoice(currentCode,new FormData(form).get('identification'));$('#customer-invoice').innerHTML=printableInvoice(currentInvoice);feedback('Factura guardada.');}
    catch(error){fail(error);}finally{button.disabled=false;}
  });
  const load = async (token, selected = false) => {
    const result=await findOrder(token);currentCode=token;currentInvoice=null;
    $('#order').innerHTML = receipt(result);
    if(result.status==='PENDIENTE'){$('#order').insertAdjacentHTML('beforeend',cancelOrderAction());if(['TARJETA','TRANSFERENCIA'].includes(result.paymentMethod?.name))$('#order').insertAdjacentHTML('beforeend',demoPaymentForm(result.paymentMethod.name));if($('#card-wallet-root'))await initializeCards($('#card-wallet-root'));}
    if(result.status==='CONFIRMADA'){
      $('#order').insertAdjacentHTML('beforeend',invoiceSection());
      try{currentInvoice=await orderInvoice(token);$('#customer-invoice').innerHTML=printableInvoice(currentInvoice);}
      catch(error){if(error.status!==404)throw error;$('#customer-invoice').innerHTML=issueInvoiceForm();}
    }
    if (selected) removeSession(accountKey('urban-order-lookup'));
  };
  $('#order').innerHTML = lookupPrompt();
  $('#lookup').addEventListener('submit', async (event) => {
    event.preventDefault();
    try { await load($('#token').value.trim()); feedback('Pedido encontrado en la tienda.'); }
    catch (error) { fail(error); }
  });
  const selected = readSession(accountKey('urban-order-lookup'));
  const token = selected || pendingOrderCode() || readSession(accountKey('urban-order-token'));
  if (typeof token === 'string' && token) await load(token, Boolean(selected));
}
