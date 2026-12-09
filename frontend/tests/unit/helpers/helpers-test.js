import { module, test } from 'qunit';
import money from 'frontend/helpers/money';
import stateLabel from 'frontend/helpers/state-label';
import badgeTone from 'frontend/helpers/badge-tone';
import eq from 'frontend/helpers/eq';
import list from 'frontend/helpers/list';

module('Unit | Helpers | plantillas', function () {
  test('money muestra dólares desde centavos', function (assert) {
    assert.true(money(2645).includes('26,45'));
  });

  test('estados con nombre y color', function (assert) {
    assert.strictEqual(stateLabel('CONFIRMADA'), 'Confirmado');
    assert.strictEqual(stateLabel('gestor_pedidos'), 'Gestión de pedidos');
    assert.strictEqual(badgeTone('PAGADO'), 'positive');
    assert.strictEqual(badgeTone('CANCELADA'), 'negative');
  });

  test('eq y list', function (assert) {
    assert.true(eq('a', 'a'));
    assert.deepEqual(list(1, null, 2), [1, 2]);
  });
});
