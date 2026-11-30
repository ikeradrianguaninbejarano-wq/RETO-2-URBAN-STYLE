import {initializeCards} from './cards.js';
import {walletRoot} from '../views/cards.js';
import {paymentDetails} from '../models/cards.js';
import { requireSession, openOrderReceipt } from './auth.js';
import { hasPermission, accountKey, clearAuth, session } from '../models/session.js';
import { myOrders, currentUser } from '../models/auth.js';
import { api } from '../models/api.js';
import * as experience from '../models/experience.js';
import * as business from '../models/business.js';
import { loadInvoices } from '../models/invoices.js';
import { invoiceList } from '../views/invoices.js';
import { invoiceView } from '../views/business.js';
import { readSession, removeSession } from '../models/storage.js';
import { findOrder, pendingOrderCode, cancelOrder } from '../models/orders.js';
import { payDemo } from '../models/demo-payment.js';
import { loadProducts } from '../models/catalog.js';
import { printDocument } from './print.js';
import * as view from '../views/customer.js';

async function copy(text,root){try{await navigator.clipboard.writeText(text);const box=root.querySelector('#customer-feedback')||document.querySelector('#feedback');box.textContent='Copiado.';}catch{const box=document.querySelector('#feedback');box.textContent='No se pudo copiar. Selecciona el texto y cópialo manualmente.';}}
function forms(root,user,options={}) {
 root.addEventListener('submit',async event=>{
  const f=event.target,op=f.dataset.uxOp;if(!op?.startsWith('customer-'))return;
  event.preventDefault();if(!f.reportValidity()||f.dataset.busy)return;
  if(session()?.user.id!==user.id){f.querySelector('.ux-result').textContent='La cuenta cambió. Recarga antes de continuar.';return;}
  f.dataset.busy='true';const b=f.querySelector('[type="submit"]'),box=f.querySelector('.ux-result');b.disabled=true;box.textContent='Guardando…';
  try{
   const data=Object.fromEntries(new FormData(f));
   if(op==='customer-request'){const r=await experience.customerRequest({subject:data.subject,message:data.message,...(data.orderId?{orderId:Number(data.orderId)}:{})});box.innerHTML=view.helpSent(r.id);f.reset();}
   if(op==='customer-profile'){await experience.profile(data);await currentUser();box.textContent='Tus datos fueron actualizados.';}
   if(op==='customer-password'){
    if(data.password!==data.confirmPassword)throw new Error('Las contraseñas nuevas no coinciden.');
    await experience.password({currentPassword:data.currentPassword,password:data.password});clearAuth();location.assign('login.html?passwordChanged=1');
   }
   if(op==='customer-invoice'){const result=await business.issueInvoice(options.orderCode,data.identification);options.onInvoice?.(result);}
  }catch(error){box.textContent=error.message;}finally{delete f.dataset.busy;b.disabled=false;}
 });
}
export async function customerAccount() {
 let user=await requireSession('cuenta.html');if(!user)return;
 const root=document.querySelector('#auth-content'),staff=hasPermission(user,'panel');
 if(staff){root.innerHTML=view.profile(user,true);forms(root,user);return;}
 const tab=['pedidos','facturas','tarjetas','consultas','perfil'].includes(new URLSearchParams(location.search).get('vista'))?new URLSearchParams(location.search).get('vista'):'pedidos';
 let page=1,selectedInvoice=null;
 root.innerHTML=view.accountShell(user,tab);const content=root.querySelector('#customer-content');
 const render=async()=>{
  content.setAttribute('aria-busy','true');
  try{
   if(tab==='pedidos'){
    const result=await myOrders(page);let images={};try{const products=await loadProducts();for(const p of products)for(const v of p.variants)images[v.variantId]=p.image;}catch{}
    content.innerHTML=view.ordersList(result,images);
   }else if(tab==='facturas'){content.innerHTML=invoiceList(await loadInvoices(page,true),true)+view.invoicePreviewRoot();}
   else if(tab==='tarjetas'){content.innerHTML=walletRoot();await initializeCards(content.querySelector('#card-wallet-root'),false);}
   else if(tab==='consultas'){content.innerHTML=view.requestsList(await api.get('/solicitudes/mias?page='+page+'&limit=10'));}
   else {user=await currentUser();content.innerHTML=view.profile(user);}
  }catch(error){content.innerHTML=view.error(error.message);}finally{content.setAttribute('aria-busy','false');}
 };
 const refreshReplies=async()=>{
  if(tab!=='consultas'||document.hidden||session()?.user.id!==user.id)return;
  const result=await api.get('/solicitudes/mias?page='+page+'&limit=10');
  if(session()?.user.id!==user.id)return;
  const temporary=document.createElement('div');temporary.innerHTML=view.requestsList(result);
  const list=content.querySelector('[data-requests-list]');if(list)list.replaceWith(temporary.querySelector('[data-requests-list]'));
 };
 if(tab==='consultas'){
  window.addEventListener('focus',()=>refreshReplies().catch(()=>{}));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshReplies().catch(()=>{});});
  const timer=setInterval(()=>refreshReplies().catch(()=>{}),15000);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
 }
 root.addEventListener('click',async event=>{
  const b=event.target.closest('button');if(!b||b.disabled)return;
  try{
   if(b.hasAttribute('data-refresh-requests'))await refreshReplies();
   else if(b.dataset.customerOrder)openOrderReceipt(b.dataset.customerOrder);
   else if(b.dataset.uxPage||b.dataset.invoicePage){page=Number(b.dataset.uxPage||b.dataset.invoicePage);await render();}
   else if(b.dataset.openInvoice){selectedInvoice=await business.invoice(Number(b.dataset.openInvoice));root.querySelector('#account-invoice-preview').innerHTML=invoiceView(selectedInvoice)+view.invoiceActions();root.querySelector('#account-invoice-preview').scrollIntoView({behavior:'smooth'});}
   else if(b.hasAttribute('data-customer-print')&&selectedInvoice)printDocument(invoiceView(selectedInvoice));
  }catch(error){root.querySelector('#customer-feedback').innerHTML=view.error(error.message);}
 });
 forms(root,user);await render();
 try{const recent=await api.get('/solicitudes/mias?limit=100'),count=recent.data.filter(r=>r.response).length,link=root.querySelector('a[href="cuenta.html?vista=consultas"]');if(link&&count)link.textContent='Mis consultas · '+count+' con respuesta';}catch{}
}
export async function customerOrder(){
 const user=await requireSession('pedido.html');if(!user)return;
 const root=document.querySelector('#order');let code='',invoice=null;
 const render=async token=>{
  const order=await findOrder(token);code=token;invoice=null;
  let settings={},afterSale={};
  try{[settings,afterSale]=await Promise.all([experience.settings(),api.get('/pedidos/'+token+'/posventa')]);}catch{}
  root.innerHTML=view.orderPage(order,settings,afterSale);
  if(root.querySelector('#card-wallet-root'))await initializeCards(root.querySelector('#card-wallet-root'));
  if(order.status==='CONFIRMADA'){
   const box=root.querySelector('#customer-invoice');
   try{invoice=await business.orderInvoice(token);box.innerHTML=invoiceView(invoice)+view.invoiceActions();}
   catch(error){
    if(error.status===404 && afterSale.identification){
     try{invoice=await business.issueInvoice(token,afterSale.identification);box.innerHTML=invoiceView(invoice)+view.invoiceActions();}
     catch(issueError){box.innerHTML=view.error(issueError.message)+view.invoicePlaceholder(afterSale.identification);}
    }else box.innerHTML=error.status===404?view.invoicePlaceholder(afterSale.identification||''):view.error(error.message);
   }
  }
 };
 root.addEventListener('click',async event=>{
  const b=event.target.closest('button');if(!b||b.disabled)return;
  try{
   if(b.hasAttribute('data-customer-refresh')){b.disabled=true;await render(code);}
   else if(b.hasAttribute('data-customer-cancel')){if(!window.confirm('¿Cancelar este pedido pendiente? Si ya transferiste, consulta primero con la tienda.'))return;b.disabled=true;await cancelOrder(code);await render(code);}
   else if(b.hasAttribute('data-customer-print')&&invoice)printDocument(invoiceView(invoice));
   else if(b.dataset.copy)await copy(b.dataset.copy,root);
  }catch(error){document.querySelector('#feedback').innerHTML=view.error(error.message);b.disabled=false;}
 });
 root.addEventListener('submit',async event=>{
  const f=event.target;if(!f.matches('[data-demo-payment]'))return;event.preventDefault();const b=f.querySelector('button');if(b.disabled)return;b.disabled=true;
  try{const method=f.dataset.paymentMethod;await payDemo(code,method==='TRANSFERENCIA'?'demo_transfer':'demo_approved',paymentDetails(f,method));await render(code);}catch(error){f.querySelector('.form-result').textContent=error.message;b.disabled=false;}
 });
 forms(root,user,{get orderCode(){return code;},onInvoice:result=>{invoice=result;root.querySelector('#customer-invoice').innerHTML=invoiceView(result)+view.invoiceActions();}});
 document.querySelector('#lookup')?.addEventListener('submit',async event=>{event.preventDefault();try{await render(document.querySelector('#token').value.trim());}catch(error){document.querySelector('#feedback').innerHTML=view.error(error.message);}});
 root.innerHTML=view.lookup();
 const selected=readSession(accountKey('urban-order-lookup')),token=selected||pendingOrderCode()||readSession(accountKey('urban-order-token'));
 if(typeof token==='string'&&token){try{await render(token);if(selected)removeSession(accountKey('urban-order-lookup'));}catch(error){root.innerHTML=view.error(error.message);}}
}
