import { module, test } from 'qunit';
import { validRoleSet, hasPermission } from 'frontend/utils/session';
import { workspaceFor, allowedModule } from 'frontend/utils/menu';
import { safeReturnPage } from 'frontend/utils/routes';

module('Unit | Utils | session, roles y menú del panel', function () {
  test('roles válidos con los mismos nombres de la base de datos', function (assert) {
    assert.true(validRoleSet(['admin']));
    assert.true(validRoleSet(['gestor_pedidos', 'inventario']));
    assert.false(validRoleSet(['user', 'admin']));
    assert.false(validRoleSet(['root']));
  });

  test('permisos por rol', function (assert) {
    assert.true(hasPermission({ roles: ['admin'] }, 'users'));
    assert.true(hasPermission({ roles: ['gestor_pedidos'] }, 'orders'));
    assert.false(hasPermission({ roles: ['gestor_pedidos'] }, 'products'));
    assert.false(hasPermission({ roles: ['user'] }, 'panel'));
  });

  test('cada perfil ve solo sus módulos', function (assert) {
    const gestor = { roles: ['gestor_pedidos'] };
    assert.deepEqual(
      workspaceFor(gestor).tasks.map((t) => t.id),
      ['pedidos', 'facturas', 'posventa', 'solicitudes'],
    );
    assert.false(allowedModule(gestor, 'productos'));
    assert.strictEqual(workspaceFor({ roles: ['admin'] }).tasks.length, 13);
  });

  test('solo se vuelve a páginas propias después del login', function (assert) {
    assert.strictEqual(safeReturnPage('cliente.checkout'), 'cliente.checkout');
    assert.strictEqual(safeReturnPage('admin.pedidos'), 'admin.pedidos');
    assert.strictEqual(safeReturnPage('https://malicioso.com'), null);
    assert.strictEqual(safeReturnPage('admin.login'), null);
  });
});
