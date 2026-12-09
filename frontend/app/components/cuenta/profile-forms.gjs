import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { LinkTo } from '@ember/routing';
import UxForm from 'frontend/components/ui/ux-form';
import UxField from 'frontend/components/ui/ux-field';
import stateLabel from 'frontend/helpers/state-label';
import * as experience from 'frontend/utils/experience';
import { currentUser } from 'frontend/utils/auth';
import { clearAuth } from 'frontend/utils/session';

const roleNames = (roles) => roles.map(stateLabel).join(', ');

// "Mis datos" y cambio de contraseña (cliente y personal).
export default class ProfileForms extends Component {
  @service session;
  @service router;

  @action async saveProfile(data) {
    await experience.profile(data);
    await currentUser();
    this.session.refresh();
    return 'Tus datos fueron actualizados.';
  }

  @action async savePassword(data) {
    if (data.password !== data.confirmPassword)
      throw new Error('Las contraseñas nuevas no coinciden.');
    await experience.password({
      currentPassword: data.currentPassword,
      password: data.password,
    });
    clearAuth();
    this.router.transitionTo('cliente.login', {
      queryParams: { passwordChanged: '1' },
    });
    return '';
  }

  <template>
    {{#if @staff}}
      <div class="ux-heading">
        <div>
          <p class="eyebrow">PERFIL DEL PERSONAL</p>
          <h1>{{@user.name}}</h1>
          <p>{{@user.email}} · {{roleNames @user.roles}}</p>
        </div>
        <LinkTo class="ux-secondary" @route="admin.index">Mi espacio</LinkTo>
      </div>
    {{else}}
      <UxForm
        @op="customer-profile"
        @title="Mis datos"
        @button="Guardar mis datos"
        @onSubmit={{this.saveProfile}}
      >
        <UxField
          @label="Nombres"
          @name="name"
          @value={{@user.name}}
          required
          minlength="2"
          maxlength="100"
        />
        <UxField
          @label="Apellidos"
          @name="lastName"
          @value={{@user.lastName}}
          maxlength="100"
        />
        <UxField
          @label="Teléfono"
          @name="phone"
          @type="tel"
          @value={{@user.phone}}
          required
          pattern="[+0-9 \(\)\-]{7,30}"
        />
        <UxField
          @label="Identificación"
          @name="identification"
          @value={{@user.identification}}
          pattern="[A-Za-z0-9\-]{5,30}"
          maxlength="30"
        />
        <p class="ux-muted ux-wide">Correo de acceso:
          {{@user.email}}. Los cambios de perfil no alteran comprobantes ya
          emitidos.</p>
      </UxForm>
    {{/if}}
    <UxForm
      @op="customer-password"
      @title="Cambiar contraseña"
      @button="Cambiar contraseña"
      @onSubmit={{this.savePassword}}
    >
      <UxField
        @label="Contraseña actual"
        @name="currentPassword"
        @type="password"
        required
        autocomplete="current-password"
      />
      <UxField
        @label="Nueva contraseña"
        @name="password"
        @type="password"
        required
        minlength="8"
        maxlength="72"
        autocomplete="new-password"
      />
      <UxField
        @label="Repetir nueva contraseña"
        @name="confirmPassword"
        @type="password"
        required
        minlength="8"
        autocomplete="new-password"
      />
      <p class="ux-wide ux-muted">Al guardar se cerrarán las sesiones anteriores
        y podrás iniciar sesión con tu nueva contraseña.</p>
    </UxForm>
  </template>
}
