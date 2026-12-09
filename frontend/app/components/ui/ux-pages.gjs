import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';

// Paginación de listados del panel y de Mi cuenta.
export default class UxPages extends Component {
  get p() {
    return this.args.pagination;
  }

  get pages() {
    return Math.max(1, this.p.totalPages);
  }

  <template>
    <nav class="ux-pagination" aria-label="Páginas del listado">
      <button
        type="button"
        disabled={{if (lte this.p.page 1) true false}}
        {{on "click" (fn @onPage (dec this.p.page))}}
      >Anterior</button>
      <span>Página
        {{this.p.page}}
        de
        {{this.pages}}
        ·
        {{this.p.total}}
        registros</span>
      <button
        type="button"
        disabled={{if (gte this.p.page this.p.totalPages) true false}}
        {{on "click" (fn @onPage (inc this.p.page))}}
      >Siguiente</button>
    </nav>
  </template>
}

function lte(a, b) {
  return a <= b;
}
function gte(a, b) {
  return a >= b;
}
function inc(n) {
  return n + 1;
}
function dec(n) {
  return n - 1;
}
