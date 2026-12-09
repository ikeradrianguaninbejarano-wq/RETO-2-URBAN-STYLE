import Controller from '@ember/controller';

// ?seccion=envios abre y muestra esa pregunta (reemplaza los enlaces ayuda.html#envios).
export default class AyudaController extends Controller {
  queryParams = ['seccion'];
  seccion = '';
}
