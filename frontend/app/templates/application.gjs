import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { pageTitle } from 'ember-page-title';
import SiteHeader from 'frontend/components/layout/site-header';
import StaffLayout from 'frontend/components/layout/staff-layout';
import SiteFooter from 'frontend/components/layout/site-footer';
import FeedbackArea from 'frontend/components/layout/feedback-area';
import CartDrawer from 'frontend/components/tienda/cart-drawer';
import QuickView from 'frontend/components/tienda/quick-view';
import ImageZoom from 'frontend/components/tienda/image-zoom';
import ShopToast from 'frontend/components/tienda/shop-toast';

// Estructura común: encabezado (tienda o personal), mensajes, contenido y pie.
export default class Application extends Component {
  @service session;

  // El enlace "Saltar al contenido" no puede cambiar el # de la URL (lo usa el router).
  @action skip(event) {
    event.preventDefault();
    document.getElementById('contenido')?.focus();
  }

  <template>
    {{pageTitle "URBAN STYLE"}}
    <a class="skip" href="#contenido" {{on "click" this.skip}}>Saltar al
      contenido</a>
    {{#if this.session.isStaff}}
      <StaffLayout />
    {{else}}
      <SiteHeader />
    {{/if}}
    <FeedbackArea />
    <main id="contenido" tabindex="-1">
      {{outlet}}
    </main>
    {{#unless this.session.isStaff}}
      <SiteFooter />
    {{/unless}}
    <CartDrawer />
    <QuickView />
    <ImageZoom />
    <ShopToast />
  </template>
}
