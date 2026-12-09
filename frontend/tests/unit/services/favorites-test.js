import { module, test } from 'qunit';
import { setupTest } from 'frontend/tests/helpers';

module('Unit | Service | favorites', function (hooks) {
  setupTest(hooks);
  hooks.beforeEach(() => sessionStorage.clear());

  test('guarda y quita favoritos', function (assert) {
    const favorites = this.owner.lookup('service:favorites');
    assert.true(favorites.toggle(3));
    assert.true(favorites.has(3));
    assert.false(favorites.toggle(3));
    assert.false(favorites.has(3));
  });
});
