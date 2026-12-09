import Controller from '@ember/controller';

// ?vista=pedidos|facturas|tarjetas|consultas|perfil
export default class MiCuentaController extends Controller {
  queryParams = ['vista'];
  vista = 'pedidos';
}
