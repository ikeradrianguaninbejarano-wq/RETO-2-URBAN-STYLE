import Component from '@glimmer/component';
import { htmlSafe } from '@ember/template';
import { money } from 'frontend/utils/format';

// Avance hacia el envío gratuito (desde 100 USD después de descuentos).
export default class ShippingProgress extends Component {
  get remaining() {
    return Math.max(0, 10000 - (this.args.subtotal || 0));
  }

  get progress() {
    return Math.min(100, Math.max(0, (this.args.subtotal || 0) / 100));
  }

  get message() {
    if (this.args.empty) return 'Tu próximo look empieza con una prenda.';
    return this.remaining
      ? `Te faltan ${money(this.remaining)} para el envío gratis.`
      : '¡Envío gratis desbloqueado!';
  }

  get unlocked() {
    return this.remaining === 0 && !this.args.empty;
  }

  get barStyle() {
    return htmlSafe(`width:${this.progress}%`);
  }

  <template>
    <div class="shipping-progress {{if this.unlocked 'unlocked'}}">
      <p><span aria-hidden="true">↗</span> {{this.message}}</p>
      <div
        role="progressbar"
        aria-label="Avance hacia el envío gratuito"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={{this.progress}}
        aria-valuetext={{this.message}}
      ><span style={{this.barStyle}}></span></div>
      <small>Gratis desde 100 USD después de descuentos.</small>
    </div>
  </template>
}
