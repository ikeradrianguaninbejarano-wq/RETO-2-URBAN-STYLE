import Component from '@glimmer/component';
import { service } from '@ember/service';

// Aviso flotante que repite el último mensaje durante unos segundos.
export default class ShopToast extends Component {
  @service feedback;

  <template>
    <div
      id="shop-toast"
      class="shop-toast {{if this.feedback.error 'is-error'}}"
      aria-hidden="true"
      hidden={{if this.feedback.toast false true}}
    >{{this.feedback.message}}</div>
  </template>
}
