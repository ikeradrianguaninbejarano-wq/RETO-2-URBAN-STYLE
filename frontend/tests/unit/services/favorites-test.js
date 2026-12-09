import { module, test } from 'qunit';
import { setupTest } from 'frontend/tests/helpers';
import { storeAuth, clearAuth } from 'frontend/utils/session';

module('Unit | Service | favorites', function (hooks) {
  setupTest(hooks);
  hooks.beforeEach(() => sessionStorage.clear());
  hooks.afterEach(() => clearAuth());

  test('con sesión guarda y quita favoritos', function (assert) {
    storeAuth({
      token: 'prueba',
      usuario: { id: 7, roles: ['user'] },
      expiresIn: 600,
    });
    const favorites = this.owner.lookup('service:favorites');
    assert.true(favorites.toggle(3));
    assert.true(favorites.has(3));
    assert.false(favorites.toggle(3));
    assert.false(favorites.has(3));
  });

  test('sin sesión no guarda nada', function (assert) {
    const favorites = this.owner.lookup('service:favorites');
    assert.throws(() => favorites.toggle(3), /Inicia sesión/);
    assert.false(favorites.has(3));
    assert.deepEqual(favorites.ids, []);
  });
});
