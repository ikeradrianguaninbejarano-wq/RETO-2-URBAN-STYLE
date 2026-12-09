import { module, test } from 'qunit';
import { kardexRows, adjustmentState } from 'frontend/utils/inventory';

module('Unit | Utils | inventario', function () {
  test('una salida no deja saldo negativo', function (assert) {
    assert.deepEqual(adjustmentState(0, 'SALIDA', 1), {
      error: 'El lote no tiene unidades disponibles para una salida.',
      result: 0,
    });
    assert.strictEqual(adjustmentState(3, 'SALIDA', 4).result, 0);
    assert.notStrictEqual(adjustmentState(3, 'SALIDA', 4).error, '');
    assert.deepEqual(adjustmentState(3, 'SALIDA', 3), { error: '', result: 0 });
    assert.deepEqual(adjustmentState(0, 'ENTRADA', 2), {
      error: '',
      result: 2,
    });
  });

  test('kardex con etiquetas legibles y sin ids internos', function (assert) {
    const [row] = kardexRows([
      {
        num_kardex: 7,
        num_movimiento: 7,
        cod_variante: 1,
        cod_lote: 2,
        fecha_movimiento: '2026-12-09T20:24:09.455Z',
        cantidad: 2,
        signo: -1,
        costo_unitario: '10.00',
        valor_movimiento: '-20.00',
        saldo_cantidad: '5',
        valor_saldo: '50.00',
      },
    ]);
    assert.deepEqual(Object.keys(row), [
      'N.º',
      'Fecha',
      'Tipo',
      'Cantidad',
      'Costo unitario',
      'Valor del movimiento',
      'Saldo (unidades)',
      'Saldo (USD)',
    ]);
    assert.strictEqual(row.Tipo, 'Salida');
    assert.false(row.Fecha.includes('T20:24'));
  });
});
