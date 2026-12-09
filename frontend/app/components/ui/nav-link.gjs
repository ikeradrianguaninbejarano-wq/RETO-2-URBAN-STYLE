import Component from '@glimmer/component';
import { service } from '@ember/service';
import { LinkTo } from '@ember/routing';

// Enlace de navegación que marca aria-current="page" en la página activa.
export default class NavLink extends Component {
  @service router;

  get current() {
    return this.router.currentRouteName === this.args.route
      ? 'page'
      : undefined;
  }

  <template>
    <LinkTo
      @route={{@route}}
      class={{@class}}
      aria-current={{this.current}}
      ...attributes
    >{{yield}}</LinkTo>
  </template>
}
