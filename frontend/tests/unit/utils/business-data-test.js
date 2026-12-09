import { module, test } from 'qunit';
import { toCents, csv } from 'frontend/utils/business-data';
import { label, cellValue } from 'frontend/utils/labels';

module('Unit | Utils | business-data (panel)', function () {
  test('convierte importes a centavos', function (assert) {
    assert.strictEqual(toCents('12.5'), 1250);
    assert.strictEqual(toCents('0.99'), 99);
    assert.throws(() => toCents('-1'));
    assert.throws(() => toCents('1.999'));
  });

  test('CSV protegido contra fórmulas (OWASP: inyección en hojas de cálculo)', function (assert) {
    const text = csv([{ nombre: '=HYPERLINK("x")', total: 10 }]);
    assert.true(text.includes(`"'=HYPERLINK(""x"")"`));
  });

  test('nombres de columnas y celdas legibles', function (assert) {
    assert.strictEqual(label('stock_actual'), 'Disponible');
    assert.strictEqual(cellValue(true), 'Sí');
    assert.strictEqual(cellValue(null), '—');
  });
});
