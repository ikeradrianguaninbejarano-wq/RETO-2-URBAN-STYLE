import { login as signIn, register, currentUser, logout, myOrders } from '../models/auth.js';
import { hasPermission, session, accountKey } from '../models/session.js';
import { writeSession,readCart } from '../models/storage.js';
import {rememberCheckout} from '../models/checkout-continuation.js';
import { loginView, accountView, ordersView, publicCatalogLink, requestsSection } from '../views/auth.js';
import { $, fail, feedback } from './ui.js';
import { myRequests } from '../models/business.js';
import { dataTable } from '../views/business.js';
import { accountWelcome } from '../views/workspace.js';
import { loadInvoices } from '../models/invoices.js';
import { invoice } from '../models/business.js';
import { invoiceList, myInvoicesSection } from '../views/invoices.js';
import { printableInvoice } from '../views/order-actions.js';
import { invoiceView } from '../views/business.js';
import { printDocument } from './print.js';
const destinations = ['catalogo.html','checkout.html','cuenta.html','pedido.html','panel.html','negocio.html'];
export function loginUrl(returnTo) { return 'login.html?return=' + encodeURIComponent(destinations.includes(returnTo) ? returnTo : 'cuenta.html') + (returnTo === 'panel.html' ? '&personal=1' : ''); }
export function openOrderReceipt(token) {
  const key = accountKey('urban-order-lookup');
  if (!key || !/^[a-f0-9]{48}$/.test(token) || !writeSession(key, token)) {
    fail(new Error('Permite sessionStorage para abrir el comprobante sin exponer su código en la dirección.'));
    return;
  }
  location.assign('pedido.html');
}
export async function requireSession(returnTo) {
  if (!session()) { if(returnTo==='checkout.html')rememberCheckout();location.replace(loginUrl(returnTo)); return null; }
  try { return await currentUser(); }
  catch (error) { if (error.status === 401) { if(returnTo==='checkout.html')rememberCheckout();location.replace(loginUrl(returnTo)); return null; } throw error; }
}
export async function login() {
  const params = new URLSearchParams(location.search), staff = params.get('personal') === '1';
  $('#auth-content').innerHTML = loginView(staff);
  $('#auth-content').insertAdjacentHTML('beforeend', publicCatalogLink());
  if (params.has('return')) feedback('Inicia sesión o crea tu cuenta para continuar. Tu bolsa se conserva.');
  if (params.get('passwordChanged') === '1') feedback('Contraseña actualizada. Inicia sesión con tu nueva contraseña.');
  if (params.get('registered') === '1') feedback('Tu cuenta fue creada. Inicia sesión con tu correo y contraseña para continuar.');
  if (params.get('logout') === 'error') feedback('La sesión local se cerró, pero la API no confirmó la revocación. Inicia sesión de nuevo cuando el servicio esté disponible.', true);
  for (const form of document.querySelectorAll('[data-auth-form]')) form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    if (data.phone === '') delete data.phone;
    const submit = form.querySelector('[type="submit"]'); submit.disabled = true;
    try {
      if (new TextEncoder().encode(data.password).length > 72) throw new Error('La contraseña no puede superar los 72 bytes.');
      if (form.dataset.authForm === 'register') {
        await register(data);
        const target = destinations.includes(params.get('return')) ? params.get('return') : 'cuenta.html';
        location.assign(loginUrl(target) + '&registered=1'); return;
      }
      const user = await signIn(data);
      const personnel = hasPermission(user, 'panel');
      const destination = personnel ? (['panel.html','negocio.html','cuenta.html'].includes(params.get('return')) ? params.get('return') : 'panel.html') : (['checkout.html','pedido.html'].includes(params.get('return')) ? params.get('return') : readCart().length ? 'checkout.html' : 'catalogo.html');
      location.assign(destination);
    } catch (error) { fail(error); }
    finally { submit.disabled = false; }
  });
}
export async function account() {
  const user = await requireSession('cuenta.html'); if (!user) return;
  $('#auth-content').innerHTML = accountWelcome(user, hasPermission(user, 'panel'));
  if(hasPermission(user,'panel')) return;
  $('#auth-content').insertAdjacentHTML('beforeend', myInvoicesSection());
  $('#auth-content').insertAdjacentHTML('beforeend', requestsSection());
  $('#sign-out').addEventListener('click', async () => {
    try { await logout(); location.assign('index.html'); }
    catch {
      location.assign('login.html?logout=error');
    }
  });
  let invoicePage = 1, selectedInvoice = null;
  const renderInvoices = async () => { $('#my-invoices').innerHTML = invoiceList(await loadInvoices(invoicePage, true), true); };
  $('#my-invoices-section').addEventListener('click', async event => {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    button.disabled = true;
    try {
      if (button.dataset.invoicePage) { invoicePage = Number(button.dataset.invoicePage); await renderInvoices(); }
      if (button.dataset.openInvoice) {
        selectedInvoice = await invoice(Number(button.dataset.openInvoice));
        $('#account-invoice-preview').innerHTML = printableInvoice(selectedInvoice);
        $('#account-invoice-preview .invoice-sheet').setAttribute('tabindex', '-1');
        $('#account-invoice-preview .invoice-sheet').focus();
      }
      if (button.hasAttribute('data-print-invoice') && selectedInvoice) printDocument(invoiceView(selectedInvoice));
    } catch (error) { fail(error); } finally { button.disabled = false; }
  });
  let page = 1;
  const render = async () => { const result = await myOrders(page); $('#my-orders').innerHTML = ordersView(result); };
  $('#my-orders').addEventListener('click', event => {
    const receiptLink = event.target.closest('[data-order-token]');
    if (receiptLink) {
      event.preventDefault();
      openOrderReceipt(receiptLink.dataset.orderToken);
      return;
    }
    const button = event.target.closest('[data-order-page]'); if (!button || button.disabled) return;
    page = Number(button.dataset.orderPage); render().catch(fail);
  });
  await Promise.all([
    render().catch(fail), renderInvoices().catch(fail),
    myRequests().then(result => { $('#my-requests').innerHTML=dataTable(result.data.map(r=>({solicitud:r.codMensaje,motivo:r.motivo,mensaje:r.mensaje,estado:r.status,respuesta:r.response})), 'Últimas solicitudes'); }).catch(fail),
  ]);
}
