import Controller from '@ember/controller';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';

// Los filtros y la página se reflejan en la URL (#/catalogo?categoria=Camisetas&page=2).
export default class CatalogoController extends Controller {
  queryParams = [
    'q',
    'categoria',
    'talla',
    'color',
    'precio',
    'orden',
    'page',
    'buscar',
  ];
  @tracked q = '';
  @tracked categoria = '';
  @tracked talla = '';
  @tracked color = '';
  @tracked precio = '';
  @tracked orden = '';
  @tracked page = 1;
  @tracked buscar = '';

  get values() {
    const { q, categoria, talla, color, precio, orden } = this;
    return { q, categoria, talla, color, precio, orden };
  }

  @action update(values, page) {
    Object.assign(this, {
      ...values,
      orden: values.orden === 'selection' ? '' : values.orden,
      page,
      buscar: '',
    });
  }
}
