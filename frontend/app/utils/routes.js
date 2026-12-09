// Rutas de la aplicación Ember y recursos estáticos (public/assets).
import ENV from 'frontend/config/environment';

// Nombre de cada página en el router de Ember.
export const PAGES = Object.freeze({
  home: 'index',
  catalog: 'catalogo',
  product: 'producto',
  cart: 'carrito',
  about: 'nosotros',
  contact: 'contacto',
  help: 'ayuda',
  login: 'cliente.login',
  checkout: 'cliente.checkout',
  account: 'cliente.mi-cuenta',
  order: 'cliente.pedido',
  staffLogin: 'admin.login',
  adminHome: 'admin.index',
});

// Ruta de un módulo del panel, por ejemplo admin.pedidos.
export const adminPage = (moduleId) => `admin.${moduleId}`;

// Dirección de una imagen o recurso de public/, respetando la carpeta de publicación.
export const asset = (path) =>
  `${ENV.rootURL || '/'}${String(path).replace(/^\//, '')}`;

export const isAdminPage = (page = '') => page.startsWith('admin.');

// Páginas a las que se puede volver después de iniciar sesión.
const CUSTOMER_RETURN_PAGES = [
  PAGES.catalog,
  PAGES.checkout,
  PAGES.account,
  PAGES.order,
];
const ADMIN_PAGE = /^admin\.[a-z]+$/;

// Solo se aceptan rutas propias: evita redirecciones a otros sitios.
export function safeReturnPage(page) {
  if (CUSTOMER_RETURN_PAGES.includes(page)) return page;
  if (ADMIN_PAGE.test(page || '') && page !== PAGES.staffLogin) return page;
  return null;
}

// Ruta de inicio de sesión que corresponde a la página de destino.
export const loginRouteFor = (page) =>
  isAdminPage(page) ? PAGES.staffLogin : PAGES.login;
