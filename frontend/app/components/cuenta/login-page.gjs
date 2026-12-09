import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import fieldRule from 'frontend/modifiers/field-rule';

// Inicio de sesión y registro (clientes) o acceso del personal (@staff).
export default class LoginPage extends Component {
  @service session;
  @service router;
  @service feedback;
  @service cart;
  @tracked busy = false;

  // Mensajes según cómo se llegó a esta página.
  announce = modifier(() => {
    const p = this.args.params || {};
    Promise.resolve().then(() => {
      if (p.return)
        this.feedback.show(
          'Inicia sesión o crea tu cuenta para continuar. Tu bolsa se conserva.',
        );
      if (p.registered === '1')
        this.feedback.show(
          'Tu cuenta fue creada. Inicia sesión con tu correo y contraseña para continuar.',
        );
      if (p.passwordChanged === '1')
        this.feedback.show(
          'Contraseña actualizada. Inicia sesión con tu nueva contraseña.',
        );
      if (p.logout === 'error')
        this.feedback.show(
          'La sesión local se cerró, pero la API no confirmó la revocación. Inicia sesión de nuevo cuando el servicio esté disponible.',
          true,
        );
    });
  });

  read(form) {
    if (!form.reportValidity()) return null;
    const data = Object.fromEntries(new FormData(form));
    if (data.phone === '') delete data.phone;
    if (data.lastName === '') delete data.lastName;
    if (new TextEncoder().encode(data.password).length > 72)
      throw new Error('La contraseña no puede superar los 72 bytes.');
    return data;
  }

  @action async login(event) {
    event.preventDefault();
    if (this.busy) return;
    this.busy = true;
    try {
      const data = this.read(event.target);
      if (!data) return;
      const user = await this.session.login(data);
      this.cart.reload();
      this.feedback.clear();
      this.router.transitionTo(
        this.session.destinationAfterLogin(user, this.args.params?.return),
      );
    } catch (error) {
      this.feedback.fail(error);
    } finally {
      this.busy = false;
    }
  }

  @action async register(event) {
    event.preventDefault();
    if (this.busy) return;
    this.busy = true;
    try {
      const data = this.read(event.target);
      if (!data) return;
      await this.session.register(data);
      event.target.reset();
      this.router.transitionTo('cliente.login', {
        queryParams: {
          registered: '1',
          return: this.args.params?.return || null,
        },
      });
      this.feedback.show(
        'Tu cuenta fue creada. Inicia sesión con tu correo y contraseña para continuar.',
      );
    } catch (error) {
      this.feedback.fail(error);
    } finally {
      this.busy = false;
    }
  }

  <template>
    <section class="section wrap" id="auth-content" {{this.announce}}>
      <h1>{{if @staff "ACCESO DEL PERSONAL" "MI CUENTA"}}</h1>
      <div class="auth-grid">
        <section>
          <h2>Iniciar sesión</h2>
          <form
            class="auth-form"
            aria-label="Iniciar sesión"
            {{on "submit" this.login}}
          >
            <label for="login-email">Correo electrónico</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autocomplete="username"
              maxlength="150"
              required
            />
            <label for="login-password">Contraseña</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autocomplete="current-password"
              minlength="8"
              required
            />
            <button class="button" type="submit" disabled={{this.busy}}>INICIAR
              SESIÓN</button>
          </form>
        </section>
        {{#if @staff}}
          <p>Usa tu cuenta autorizada. El sistema reconocerá tus funciones.</p>
        {{else}}
          <section>
            <h2>Crear mi cuenta</h2>
            <form
              class="auth-form"
              aria-label="Crear cuenta"
              {{on "submit" this.register}}
            >
              <label for="register-name">Nombres</label>
              <input
                id="register-name"
                name="name"
                autocomplete="given-name"
                maxlength="80"
                required
                {{fieldRule "name"}}
              />
              <label for="register-last-name">Apellidos</label>
              <input
                id="register-last-name"
                name="lastName"
                autocomplete="family-name"
                maxlength="80"
                {{fieldRule "lastName"}}
              />
              <label for="register-email">Correo electrónico</label>
              <input
                id="register-email"
                name="email"
                type="email"
                autocomplete="email"
                maxlength="150"
                required
              />
              <label for="register-phone">Teléfono</label>
              <input
                id="register-phone"
                name="phone"
                type="tel"
                autocomplete="tel"
                placeholder="09XXXXXXXX"
                {{fieldRule "phone"}}
              />
              <label for="register-password">Contraseña</label>
              <input
                id="register-password"
                name="password"
                type="password"
                autocomplete="new-password"
                minlength="8"
                aria-describedby="password-help"
                required
              />
              <p id="password-help">Usa al menos 8 caracteres. Máximo 72 bytes.</p>
              <button class="button" type="submit" disabled={{this.busy}}>CREAR
                CUENTA</button>
            </form>
          </section>
        {{/if}}
      </div>
      <p>
        {{#if @staff}}
          <LinkTo @route="cliente.login">Acceso de clientes</LinkTo>
        {{else}}
          <LinkTo @route="admin.login">Acceso del personal</LinkTo>
        {{/if}}
      </p>
      <p><LinkTo @route="catalogo">Ver catálogo sin iniciar sesión</LinkTo></p>
    </section>
  </template>
}
