import { module, test } from 'qunit';
import {
  cardErrors,
  luhn,
  digitsOnly,
  groupCardNumber,
  holderChars,
  expiryYears,
  validateCardFields,
} from 'frontend/utils/cards';

const now = new Date(2026, 11, 9); // 9 dic 2026
const valid = {
  number: '4242424242424242',
  holder: 'José Ñúñez-O’Connor',
  month: '12',
  year: '2026',
  securityCode: '123',
};

module('Unit | Utils | tarjetas de demostración', function () {
  test('solo dígitos, agrupados de 4 en 4', function (assert) {
    assert.strictEqual(digitsOnly('42a4-2 42', 16), '424242');
    assert.strictEqual(
      groupCardNumber('4242424242424242'),
      '4242 4242 4242 4242',
    );
    assert.strictEqual(holderChars('Ana 2 Pérez!'), 'Ana  Pérez');
  });

  test('16 dígitos y Luhn', function (assert) {
    assert.true(luhn('4242424242424242'));
    assert.false(luhn('4242424242424241'));
    assert.strictEqual(
      cardErrors({ ...valid, number: '4242424242424241' }, { now }).number,
      'Número de tarjeta no válido',
    );
    assert.notStrictEqual(
      cardErrors({ ...valid, number: '424242' }, { now }).number,
      '',
    );
  });

  test('vencimiento, titular y código', function (assert) {
    assert.deepEqual(cardErrors(valid, { now, complete: true }), {
      number: '',
      holder: '',
      expiry: '',
      securityCode: '',
    });
    assert.strictEqual(
      cardErrors({ ...valid, month: '11' }, { now }).expiry,
      'La tarjeta está vencida',
    );
    assert.notStrictEqual(
      cardErrors({ ...valid, holder: 'Ana 2' }, { now }).holder,
      '',
    );
    assert.notStrictEqual(
      cardErrors({ ...valid, securityCode: '12' }, { now }).securityCode,
      '',
    );
    assert.throws(() => validateCardFields({ ...valid, month: '' }, now));
    assert.deepEqual(
      expiryYears(now),
      [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036],
    );
  });
});
