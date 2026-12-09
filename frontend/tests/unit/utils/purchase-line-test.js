import { module, test } from 'qunit';
import { lineError } from 'frontend/components/admin/compras/purchase-form';

module('Unit | Compras | validación de líneas', function () {
  const variant = { codVariante: 1, precioVenta: '25.00' };

  test('el costo debe ser positivo y menor que el precio de venta', function (assert) {
    assert.strictEqual(
      lineError({ quantity: '2', cost: '10.50' }, variant),
      '',
    );
    assert.true(
      lineError({ quantity: '2', cost: '25' }, variant).includes('menor'),
    );
    assert.true(
      lineError({ quantity: '2', cost: '30' }, variant).includes('menor'),
    );
    assert.strictEqual(
      lineError({ quantity: '2', cost: '0' }, variant),
      'El costo unitario debe ser mayor que 0.',
    );
  });

  test('la cantidad debe ser entera y mayor que 0', function (assert) {
    assert.notStrictEqual(lineError({ quantity: '0', cost: '5' }, variant), '');
    assert.notStrictEqual(
      lineError({ quantity: '1.5', cost: '5' }, variant),
      '',
    );
  });
});
