import { module, test } from 'qunit';
import { setupTest } from 'frontend/tests/helpers';

const product = {
  id: 7,
  price: 1000,
  variants: [{ size: 'S', color: 'Negro', stock: 5 }],
};

module('Unit | Service | cart', function (hooks) {
  setupTest(hooks);
  hooks.beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  test('guarda la bolsa y cuenta unidades', function (assert) {
    const cart = this.owner.lookup('service:cart');
    cart.add(product, product.variants[0], 2);
    assert.strictEqual(cart.count, 2);
    assert.strictEqual(this.owner.lookup('service:cart').items.length, 1);
    cart.clear();
    assert.true(cart.isEmpty);
  });

  test('cupón en mayúsculas y vuelve a cotizar', function (assert) {
    const cart = this.owner.lookup('service:cart');
    const before = cart.revision;
    cart.setCoupon('URBAN10');
    assert.strictEqual(cart.coupon, 'URBAN10');
    assert.true(cart.revision > before);
  });
});
