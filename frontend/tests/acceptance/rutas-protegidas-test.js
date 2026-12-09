import { module, test } from 'qunit';
import { visit, currentRouteName } from '@ember/test-helpers';
import { setupApplicationTest } from 'frontend/tests/helpers';

// Sin sesión, las páginas privadas llevan al inicio de sesión correspondiente.
// visit() avisa TransitionAborted cuando la ruta redirige; eso es lo esperado aquí.
const open = (url) =>
  visit(url).catch((error) => {
    if (error.message !== 'TransitionAborted') throw error;
  });

module('Acceptance | rutas protegidas', function (hooks) {
  setupApplicationTest(hooks);
  hooks.beforeEach(() => sessionStorage.clear());

  test('checkout pide sesión de cliente', async function (assert) {
    await open('/cliente/checkout');
    assert.strictEqual(currentRouteName(), 'cliente.login');
  });

  test('mi cuenta pide sesión', async function (assert) {
    await open('/cliente/mi-cuenta');
    assert.strictEqual(currentRouteName(), 'cliente.login');
  });

  test('el panel pide sesión del personal', async function (assert) {
    await open('/admin/pedidos');
    assert.strictEqual(currentRouteName(), 'admin.login');
  });

  test('una dirección inexistente muestra la página de no encontrado', async function (assert) {
    await visit('/no-existe');
    assert.strictEqual(currentRouteName(), 'no-encontrado');
    assert.dom('h1').hasText('PÁGINA NO ENCONTRADA.');
  });
});
