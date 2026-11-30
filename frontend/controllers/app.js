import { initializeCommon } from './common.js';
import { fail } from './ui.js';
import { startupError } from '../views/states.js';
import { session, hasPermission } from '../models/session.js';
import { readSession,writeSession } from '../models/storage.js';
const pages = {
  'negocio.html': ['desk'],
  'login.html': ['login'],
  'cuenta.html': ['customerAccount'],
  'panel.html': ['desk'],
  'index.html': ['catalog', 'contact'],
  'catalogo.html': ['catalog'],
  'producto.html': ['detail'],
  'carrito.html': ['cart'],
  'checkout.html': ['checkout'],
  'pedido.html': ['customerOrder'],
  'contacto.html': ['contact'],
};
try {
  const staff = hasPermission(session()?.user,'panel');
  if(staff && !['panel.html','negocio.html','cuenta.html','login.html'].includes(document.body.dataset.page)) { location.replace('panel.html'); } else {
  initializeCommon();
  await Promise.all((pages[document.body.dataset.page] || []).map(async name => {
    const module = await import(`./${name === 'login' ? 'auth' : name.startsWith('customer') ? 'customer' : name}.js`);
    await module[name]();
  }));
  }
} catch (error) {
  document.querySelectorAll('[aria-busy]').forEach(el => {
    el.setAttribute('aria-busy', 'false');
    el.innerHTML = startupError();
  });
  document.querySelectorAll('#checkout button').forEach(el => { el.disabled = true; });
  fail(error);
}
