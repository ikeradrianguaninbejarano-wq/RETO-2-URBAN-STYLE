import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { hash } from '@ember/helper';
import { modifier } from 'ember-modifier';
import NavLink from 'frontend/components/ui/nav-link';
import Icon from 'frontend/components/ui/icon';
import LogoutButton from 'frontend/components/cuenta/logout-button';

// Encabezado de la tienda: promoción, navegación, búsqueda, bolsa y menú móvil.
export default class SiteHeader extends Component {
  @service session;
  @service cart;
  @service shop;
  @service router;
  @tracked menuOpen = false;

  constructor() {
    super(...arguments);
    // Al cambiar de página se cierra el menú móvil.
    this.router.on('routeDidChange', this.closeMenu);
  }

  willDestroy() {
    super.willDestroy(...arguments);
    this.router.off('routeDidChange', this.closeMenu);
  }

  get countLabel() {
    const units = this.cart.count;
    return `${units} ${units === 1 ? 'unidad' : 'unidades'} en la bolsa`;
  }

  @action toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  @action closeMenu() {
    this.menuOpen = false;
  }

  // Clic normal en la bolsa: abre la bolsa lateral en vez de cambiar de página.
  @action openBag(event) {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    this.closeMenu();
    this.shop.openDrawer();
  }

  // Escape cierra el menú; en escritorio el menú móvil se oculta solo.
  menuEvents = modifier((toggle) => {
    const keydown = (event) => {
      if (event.key === 'Escape' && this.menuOpen) {
        this.closeMenu();
        toggle.focus();
      }
    };
    const wide = matchMedia('(min-width:1101px)');
    const resize = (event) => event.matches && this.closeMenu();
    document.addEventListener('keydown', keydown);
    wide.addEventListener('change', resize);
    return () => {
      document.removeEventListener('keydown', keydown);
      wide.removeEventListener('change', resize);
    };
  });

  <template>
    <header>
      <div class="promo"><span class="promo-wide">ENVÍO GRATIS A PARTIR DE 100
          USD&#12288; /&#12288; DEVOLUCIONES EN 30 DÍAS</span><span
          class="promo-small"
        >ENVÍO GRATIS +100 USD · DEVOLUCIONES 30 DÍAS</span>
      </div>
      <div class="navigation">
        <LinkTo
          @route="index"
          class="brand"
          aria-label="Urban Style, inicio"
        >URBAN<span> STYLE</span></LinkTo>
        <nav class="desktop-nav" aria-label="Navegación principal">
          <NavLink @route="index">Inicio</NavLink>
          <NavLink @route="catalogo">Catálogo</NavLink>
          <NavLink @route="nosotros">Nosotros</NavLink>
          <NavLink @route="contacto">Contacto</NavLink>
          {{#if this.session.isAuthenticated}}
            <NavLink @route="cliente.mi-cuenta" class="account-link">Mi cuenta</NavLink>
          {{/if}}
        </nav>
        <div class="utilities">
          {{#unless this.session.isAuthenticated}}
            <LinkTo @route="cliente.login" class="login-link">Iniciar sesión</LinkTo>
          {{/unless}}
          <LinkTo
            @route="catalogo"
            @query={{hash buscar="1"}}
            class="icon-button"
            aria-label="Buscar prendas"
          ><Icon @name="80385" /></LinkTo>
          <LinkTo
            @route="carrito"
            class="icon-button bag-link"
            aria-controls="cart-drawer"
            aria-label="Mi bolsa"
            {{on "click" this.openBag}}
          ><Icon @name="dcfb4" /><span
              id="cart-count"
              aria-live="polite"
              aria-label={{this.countLabel}}
            >{{this.cart.count}}</span></LinkTo>
          <button
            class="icon-button menu-toggle"
            id="menu-toggle"
            type="button"
            aria-label={{if this.menuOpen "Cerrar menú" "Abrir menú"}}
            aria-expanded={{if this.menuOpen "true" "false"}}
            aria-controls="mobile-menu"
            {{on "click" this.toggleMenu}}
            {{this.menuEvents}}
          ><Icon @name="5d05b" /></button>
          {{#if this.session.isAuthenticated}}
            <LogoutButton />
          {{/if}}
        </div>
      </div>
      <nav
        class="mobile-menu"
        id="mobile-menu"
        aria-label="Menú de navegación"
        hidden={{if this.menuOpen false true}}
      >
        <NavLink @route="index">Inicio</NavLink>
        <NavLink @route="catalogo">Catálogo</NavLink>
        <NavLink @route="nosotros">Nosotros</NavLink>
        <NavLink @route="contacto">Contacto</NavLink>
        <NavLink @route="carrito">Mi bolsa</NavLink>
        <NavLink @route="cliente.pedido">Tu pedido</NavLink>
        <NavLink @route="ayuda">Ayuda</NavLink>
        {{#if this.session.isAuthenticated}}
          <NavLink @route="cliente.mi-cuenta" class="account-link">Mi cuenta</NavLink>
          <LogoutButton />
        {{else}}
          <NavLink @route="cliente.login" class="login-link">Iniciar sesión</NavLink>
        {{/if}}
      </nav>
    </header>
  </template>
}
