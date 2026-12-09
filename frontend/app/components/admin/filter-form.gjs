import Component from '@glimmer/component';
import { action } from '@ember/object';
import { on } from '@ember/modifier';

// Filtros de un listado del panel. Al buscar se guardan en la URL y vuelve la página 1.
export default class FilterForm extends Component {
  @action submit(event) {
    event.preventDefault();
    this.args.onFilter(Object.fromEntries(new FormData(event.target)));
  }

  <template>
    <form class="ux-filters" data-ux-filter {{on "submit" this.submit}}>
      {{yield}}
      <button class="button" type="submit">Buscar</button>
      <button
        class="ux-secondary"
        type="button"
        {{on "click" @onReset}}
      >Limpiar</button>
    </form>
  </template>
}
