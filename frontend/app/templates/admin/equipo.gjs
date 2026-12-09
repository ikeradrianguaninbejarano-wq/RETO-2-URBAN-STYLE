import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import FilterForm from 'frontend/components/admin/filter-form';
import UxField from 'frontend/components/ui/ux-field';
import fieldRule from 'frontend/modifiers/field-rule';
import UxSelect from 'frontend/components/ui/ux-select';
import UxPages from 'frontend/components/ui/ux-pages';
import * as users from 'frontend/utils/users';

const ROLE_LABELS = {
  admin: 'Administrador',
  gestor_pedidos: 'Gestor de pedidos',
  inventario: 'Encargado de inventario',
  user: 'Cliente',
};
const ACTIVE = [
  ['all', 'Todos'],
  ['true', 'Activos'],
  ['false', 'Inactivos'],
];
const ROLES = [
  ['', 'Todas'],
  ['user', 'Cliente'],
  ['admin', 'Administrador'],
  ['gestor_pedidos', 'Gestor de pedidos'],
  ['inventario', 'Inventario'],
];

// Cuentas de clientes y del personal: acceso, creación y funciones.
export default class AdminEquipo extends Component {
  @service workspace;
  @service router;
  activeOptions = ACTIVE;
  roleOptions = ROLES;

  get m() {
    return this.args.model;
  }

  get accounts() {
    return this.m.result.data.map((user) => ({
      ...user,
      roleText: user.roles.map((role) => ROLE_LABELS[role] || role).join(', '),
    }));
  }

  get staffRoles() {
    return this.m.roles.filter((role) => role.codigo !== 'user');
  }

  get assignable() {
    return this.m.result.data.filter((user) => user.personId);
  }

  get assignments() {
    const data = this.m.result.data;
    return this.m.assignments
      .filter((row) => data.some((user) => user.id === row.codUsuario))
      .map((row) => ({
        ...row,
        email: data.find((user) => user.id === row.codUsuario).email,
        role:
          this.m.roles.find((role) => role.codRol === row.codRol)?.nombre || '',
      }));
  }

  get activeFilter() {
    return this.args.controller.active || 'all';
  }

  async refresh(message) {
    await this.workspace.refreshCurrent();
    this.workspace.notify(message);
  }

  @action async toggle(user) {
    if (
      !window.confirm(
        '¿Cambiar el acceso de esta cuenta? Sus sesiones anteriores dejarán de ser válidas.',
      )
    )
      return;
    try {
      await users.changeActive(user.id, !user.active);
      await this.refresh('Acceso actualizado.');
    } catch (error) {
      this.workspace.notify(error.message, true);
    }
  }

  @action async removeRole(row) {
    if (!window.confirm('¿Retirar esta función de la cuenta?')) return;
    try {
      await users.removeAssignment(row.codUsuario, row.codRol);
      await this.refresh('Función retirada.');
    } catch (error) {
      this.workspace.notify(error.message, true);
    }
  }

  @action async createStaff(event) {
    event.preventDefault();
    const form = event.target;
    if (!form.reportValidity()) return;
    try {
      const values = Object.fromEntries(new FormData(form));
      await this.workspace.perform('staff-create', values, [], () =>
        users.createStaff({
          ...values,
          roles: new FormData(form).getAll('roles'),
        }),
      );
      form.reset();
      await this.refresh('Cambios guardados correctamente.');
    } catch (error) {
      this.workspace.notify(error.message, true);
    }
  }

  @action async assign(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.target));
    try {
      await this.workspace.perform('role-assign', values, [], () =>
        users.addAssignment(Number(values.userId), Number(values.roleId)),
      );
      await this.refresh('Cambios guardados correctamente.');
    } catch (error) {
      this.workspace.notify(error.message, true);
    }
  }

  <template>
    {{pageTitle "Clientes y personal"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Clientes y personal"
        @description="Funciones y accesos separados por perfil."
      />
      <FilterForm
        @onFilter={{@controller.filter}}
        @onReset={{@controller.reset}}
      >
        <UxField
          @label="Buscar nombre o correo"
          @name="q"
          @type="search"
          @value={{@controller.q}}
        />
        <UxSelect
          @name="active"
          @label="Acceso"
          @options={{this.activeOptions}}
          @value={{this.activeFilter}}
          @noEmpty={{true}}
        />
        <UxSelect
          @name="role"
          @label="Función"
          @options={{this.roleOptions}}
          @value={{@controller.role}}
          @noEmpty={{true}}
        />
      </FilterForm>
      <h2>Usuarios y roles</h2>
      <p>{{this.m.result.pagination.total}}
        cuentas registradas. Usa los filtros y las páginas para consultar todas
        las cuentas.</p>
      <div class="table-scroll">
        <table>
          <caption>Cuentas y funciones asignadas</caption>
          <thead><tr><th>Cuenta</th><th>Roles</th><th>Estado</th><th
              >Acción</th></tr></thead>
          <tbody>
            {{#each this.accounts as |user|}}
              <tr>
                <td>{{user.name}}<br />{{user.email}}</td>
                <td>{{user.roleText}}</td>
                <td>{{if user.active "Activa" "Inactiva"}}</td>
                <td><button
                    type="button"
                    {{on "click" (fn this.toggle user)}}
                  >{{if user.active "Desactivar" "Activar"}}</button></td>
              </tr>
            {{/each}}
          </tbody>
        </table>
      </div>
      <details><summary>Crear cuenta del personal</summary>
        <form
          aria-label="Crear cuenta del personal"
          id="staff-create"
          class="auth-form"
          {{on "submit" this.createStaff}}
        >
          <label for="staff-name">Nombres</label>
          <input
            id="staff-name"
            name="name"
            maxlength="80"
            required
            {{fieldRule "name"}}
          />
          <label for="staff-last">Apellidos</label>
          <input
            id="staff-last"
            name="lastName"
            maxlength="80"
            {{fieldRule "lastName"}}
          />
          <label for="staff-email">Correo</label>
          <input
            id="staff-email"
            name="email"
            type="email"
            maxlength="150"
            required
            autocomplete="off"
          />
          <label for="staff-password">Contraseña inicial</label>
          <input
            id="staff-password"
            name="password"
            type="password"
            minlength="8"
            required
            autocomplete="new-password"
          />
          <fieldset><legend>Funciones</legend>
            {{#each this.staffRoles as |role|}}
              <label><input
                  name="roles"
                  type="checkbox"
                  value={{role.codigo}}
                />
                {{role.nombre}}</label>
            {{/each}}
          </fieldset>
          <button class="button" type="submit">CREAR CUENTA</button>
        </form>
      </details>
      <details><summary>Asignar y retirar roles</summary>
        <form
          id="role-assign"
          aria-label="Asignar rol"
          class="auth-form"
          {{on "submit" this.assign}}
        >
          <label for="assign-user">Cuenta</label>
          <select id="assign-user" name="userId">
            {{#each this.assignable as |user|}}<option
                value={{user.id}}
              >{{user.email}}</option>{{/each}}
          </select>
          <label for="assign-role">Rol</label>
          <select id="assign-role" name="roleId">
            {{#each this.staffRoles as |role|}}<option
                value={{role.codRol}}
              >{{role.nombre}}</option>{{/each}}
          </select>
          <button class="button" type="submit">ASIGNAR ROL</button>
        </form>
        <ul>
          {{#each this.assignments as |row|}}
            <li>{{row.email}}
              ·
              {{row.role}}
              <button
                type="button"
                {{on "click" (fn this.removeRole row)}}
              >Retirar</button></li>
          {{/each}}
        </ul>
      </details>
      <UxPages
        @pagination={{this.m.result.pagination}}
        @onPage={{@controller.goTo}}
      />
    </section>
  </template>
}
