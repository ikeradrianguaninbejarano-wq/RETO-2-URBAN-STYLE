import { module, test } from 'qunit';
import {
  addItem,
  updateItem,
  removeItem,
  priceCart,
} from 'frontend/utils/cart';

const product = {
  id: 1,
  price: 2300,
  variants: [
    { size: 'M', color: 'Negro', stock: 3 },
    { size: 'L', color: 'Negro', stock: 0 },
  ],
};

module('Unit | Utils | cart (bolsa)', function () {
  test('añade y acumula una variante', function (assert) {
    let rows = addItem([], product, product.variants[0], 1);
    rows = addItem(rows, product, product.variants[0], 2);
    assert.deepEqual(rows, [{ id: 1, size: 'M', color: 'Negro', quantity: 3 }]);
  });

  test('no supera el stock disponible', function (assert) {
    const rows = addItem([], product, product.variants[0], 3);
    assert.throws(
      () => addItem(rows, product, product.variants[0], 1),
      /stock/,
    );
    assert.throws(() => addItem([], product, product.variants[1], 1), /stock/);
  });

  test('actualiza, valida y elimina', function (assert) {
    const rows = addItem([], product, product.variants[0], 1);
    assert.strictEqual(updateItem(rows, 0, 2, [product])[0].quantity, 2);
    assert.throws(() => updateItem(rows, 0, 9, [product]));
    assert.true(priceCart(rows, [product])[0].valid);
    assert.deepEqual(removeItem(rows, 0), []);
  });
});
