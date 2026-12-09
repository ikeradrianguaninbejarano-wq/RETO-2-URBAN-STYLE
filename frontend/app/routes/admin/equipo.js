import AdminModuleRoute from 'frontend/routes/admin/module';
import { users } from 'frontend/utils/experience';
import { loadRoles, loadAssignments } from 'frontend/utils/users';

// Clientes y personal: cuentas, funciones (roles) y acceso.
export default class AdminEquipoRoute extends AdminModuleRoute {
  moduleId = 'equipo';

  async model(params) {
    const [result, roles, assignments] = await Promise.all([
      users(this.listQuery(params)),
      loadRoles(),
      loadAssignments(),
    ]);
    return { result, roles, assignments };
  }
}
