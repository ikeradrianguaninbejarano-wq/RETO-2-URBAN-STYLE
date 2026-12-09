import EmberRouter from '@embroider/router';
import config from 'frontend/config/environment';

export default class Router extends EmberRouter {
  location = config.locationType;
  rootURL = config.rootURL;
}

Router.map(function () {
  // Tienda
  this.route('catalogo');
  this.route('producto', { path: '/producto/:id' });
  this.route('carrito');
  this.route('nosotros');
  this.route('contacto');
  this.route('ayuda');

  // Área del cliente
  this.route('cliente', function () {
    this.route('login');
    this.route('checkout');
    this.route('mi-cuenta');
    this.route('pedido');
  });

  // Panel del personal: un módulo por área de trabajo
  this.route('admin', function () {
    this.route('login');
    this.route('pedidos');
    this.route('productos');
    this.route('inventario');
    this.route('compras');
    this.route('posventa');
    this.route('facturas');
    this.route('solicitudes');
    this.route('catalogos');
    this.route('promociones');
    this.route('equipo');
    this.route('reportes');
    this.route('auditoria');
    this.route('tablas');
  });

  this.route('no-encontrado', { path: '/*path' });
});
