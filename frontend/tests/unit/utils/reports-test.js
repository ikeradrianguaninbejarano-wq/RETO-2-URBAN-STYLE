import { module, test } from 'qunit';
import {
  describe,
  userLabel,
  auditRows,
  invoiceRows,
  defaultRange,
  rangeError,
} from 'frontend/utils/reports';

module('Unit | Utils | reportes y auditoría', function () {
  test('traduce los códigos de auditoría a frases', function (assert) {
    assert.strictEqual(
      describe({ module: 'ENTREGAS', action: 'ENTREGADA', record: '10' }),
      'Marcó como entregado el pedido #10',
    );
    assert.strictEqual(
      describe({ module: 'FACTURAS', action: 'EMITIR', record: '4' }),
      'Emitió la factura #4',
    );
    assert.strictEqual(
      describe({ module: 'PEDIDOS', action: 'METODO_PAGO', record: '7' }),
      'Registró el método de pago del pedido #7',
    );
  });

  test('usuario con nombre y rol o cliente sin sesión', function (assert) {
    assert.strictEqual(userLabel({ personId: null }), 'Cliente (sin sesión)');
    assert.strictEqual(
      userLabel({ personId: 1, personName: 'Ana Pérez', roles: ['admin'] }),
      'Ana Pérez (Administración)',
    );
    const [row] = auditRows([
      {
        date: '2026-12-09T20:24:09.455Z',
        module: 'FACTURAS',
        action: 'EMITIR',
        record: '4',
        personId: null,
      },
    ]);
    assert.deepEqual(Object.keys(row), [
      'Fecha',
      'Usuario',
      'Módulo',
      'Acción',
      'Registro afectado',
      'Descripción',
    ]);
    assert.false(row.Fecha.includes('T20'));
  });

  test('facturas con moneda y fecha local sin desfase', function (assert) {
    const [row] = invoiceRows([
      {
        numero: 'ACAD-1',
        fecha: '2026-12-09T00:00:00.000Z',
        cliente: 'Ana',
        subtotal: '240',
        iva: '36',
        total: '276',
        estado: 'EMITIDA',
      },
    ]);
    assert.true(row.Fecha.startsWith('9'));
    assert.true(row.Total.includes('276'));
  });

  test('rango de fechas: Desde ≤ Hasta y últimos 30 días por defecto', function (assert) {
    assert.strictEqual(rangeError('2026-01-01', '2026-01-31'), '');
    assert.notStrictEqual(rangeError('2026-02-01', '2026-01-31'), '');
    assert.strictEqual(rangeError('', '2026-01-31'), '');
    // 9 dic 2026 a las 22:00 en Ecuador ya es 10 dic en UTC: el día sigue siendo el 9.
    assert.deepEqual(defaultRange(new Date('2026-12-10T03:00:00Z')), {
      from: '2026-11-10',
      to: '2026-12-09',
    });
  });
});
