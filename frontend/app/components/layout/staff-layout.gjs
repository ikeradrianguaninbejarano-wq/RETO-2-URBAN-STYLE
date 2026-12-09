import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import bodyClass from 'frontend/modifiers/body-class';
import WorkspaceIcon from 'frontend/components/ui/workspace-icon';
import LogoutButton from 'frontend/components/cuenta/logout-button';
import { ADMIN_MODULES } from 'frontend/utils/menu';

// Barra superior y menú lateral del personal. Reemplazan el encabezado de la tienda.
export default class StaffLayout extends Component {
  @service session;
  @service router;
  @tracked open = false;
  @tracked mobile = matchMedia('(max-width: 900px)').matches;

  constructor() {
    super(...arguments);
    // En el celular, el menú se cierra al abrir un módulo.
    this.router.on('routeDidChange', this.closeOnMobile);
  }

  willDestroy() {
    super.willDestroy(...arguments);
    this.router.off('routeDidChange', this.closeOnMobile);
  }

  get user() {
    return this.session.user;
  }

  get workspace() {
    return this.session.workspace;
  }

  get initial() {
    return (this.user?.name || 'U')[0].toUpperCase();
  }

  get links() {
    return [
      { id: 'home', title: 'Mi espacio', route: 'admin.index' },
      ...this.workspace.tasks,
    ];
  }

  get pageTitle() {
    const name = this.router.currentRouteName || '';
    if (name === 'cliente.mi-cuenta') return 'Mi perfil';
    const id = name.replace('admin.', '');
    return ADMIN_MODULES[id]?.title || 'Mi espacio';
  }

  current = (route) =>
    this.router.currentRouteName === route ? 'page' : undefined;

  get inert() {
    return this.mobile && !this.open;
  }

  @action toggle() {
    this.open = !this.open;
  }

  @action close() {
    this.open = false;
  }

  @action closeOnMobile() {
    if (this.mobile) this.open = false;
  }

  events = modifier(() => {
    const media = matchMedia('(max-width: 900px)');
    const change = () => {
      this.mobile = media.matches;
      this.open = false;
    };
    const keydown = (event) => event.key === 'Escape' && this.close();
    media.addEventListener('change', change);
    document.addEventListener('keydown', keydown);
    return () => {
      media.removeEventListener('change', change);
      document.removeEventListener('keydown', keydown);
    };
  });

  <template>
    <header
      {{bodyClass "staff-page"}}
      {{bodyClass "staff-menu-open" this.open}}
      {{this.events}}
    >
      <div class="staff-topbar">
        <p>{{this.workspace.role}}
          <span aria-hidden="true">/</span>
          <strong id="staff-page-title">{{this.pageTitle}}</strong></p>
        <LinkTo
          @route="cliente.mi-cuenta"
          class="staff-avatar"
          aria-label="Mi perfil: {{this.user.name}}"
        >{{this.initial}}</LinkTo>
        <button
          type="button"
          class="staff-menu-toggle"
          aria-expanded={{if this.open "true" "false"}}
          aria-controls="staff-navigation"
          aria-label={{if
            this.open
            "Cerrar menú de trabajo"
            "Abrir menú de trabajo"
          }}
          {{on "click" this.toggle}}
        >Menú ☰</button>
      </div>
    </header>
    <aside
      class="staff-sidebar"
      id="staff-navigation"
      aria-label="Tu espacio de trabajo"
      inert={{this.inert}}
    >
      <button
        type="button"
        class="staff-menu-close"
        aria-label="Cerrar menú de trabajo"
        {{on "click" this.close}}
      >×</button>
      <LinkTo @route="admin.index" class="staff-brand">URBAN STYLE</LinkTo>
      <p class="staff-role">{{this.workspace.role}}</p>
      <nav aria-label="Módulos de tu área">
        {{#each this.links as |link|}}
          <LinkTo
            @route={{link.route}}
            data-staff-module={{link.id}}
            aria-current={{this.current link.route}}
          ><WorkspaceIcon @name={{link.id}} /><span
            >{{link.title}}</span></LinkTo>
        {{/each}}
      </nav>
      <LinkTo
        @route="cliente.mi-cuenta"
        class="staff-profile"
        aria-current={{this.current "cliente.mi-cuenta"}}
      ><WorkspaceIcon @name="solicitudes" /><span><strong
          >{{this.user.name}}</strong><small>Mi perfil</small></span></LinkTo>
      <LogoutButton @staff={{true}} />
    </aside>
  </template>
}
