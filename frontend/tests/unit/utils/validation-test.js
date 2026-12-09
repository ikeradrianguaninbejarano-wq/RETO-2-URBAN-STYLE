import { module, test } from 'qunit';
import { validateField, patterns, onlyDigits } from 'frontend/utils/validation';

module('Unit | Utils | validation (formularios)', function () {
  test('acepta nombres con tildes, guiones y apóstrofes', function (assert) {
    assert.true(patterns.name.test('José María Núñez-Peña'));
    assert.true(patterns.name.test("Ana O'Connor"));
    assert.false(patterns.name.test('<script>'));
    assert.false(patterns.name.test('Ana2'), 'sin números');
    assert.false(patterns.name.test('Al'), 'mínimo 3 caracteres');
    assert.true(patterns.name.test('Iñaki Ávila'));
  });

  test('cédula de 10 dígitos o RUC de 13', function (assert) {
    assert.strictEqual(validateField('identification', '1728096382'), '');
    assert.strictEqual(validateField('identification', '1728096382001'), '');
    assert.strictEqual(
      validateField('identification', '17290978929191921921921 92921'),
      'Ingresa una cédula de 10 dígitos o un RUC de 13 dígitos.',
    );
    assert.notStrictEqual(validateField('identification', '17280963'), '');
    assert.notStrictEqual(validateField('identification', 'ABC1234567'), '');
  });

  test('mensajes propios en español y filtro de dígitos', function (assert) {
    assert.strictEqual(
      validateField('phone', '12'),
      'El teléfono debe tener 10 dígitos y empezar en 09.',
    );
    assert.strictEqual(onlyDigits('09a8-93 04', 10), '0989304');
    assert.strictEqual(onlyDigits('0989304247999', 10), '0989304247');
    assert.true(patterns.company.test('Textiles 2000 S.A.'));
    assert.false(patterns.company.test('12345'));
  });

  test('valida correo, teléfono, dirección y mensaje', function (assert) {
    assert.strictEqual(validateField('email', 'iker@puce.edu.ec'), '');
    assert.notStrictEqual(validateField('email', 'iker@'), '');
    assert.strictEqual(validateField('phone', '0991234567'), '');
    assert.notStrictEqual(validateField('phone', 'abc'), '');
    assert.notStrictEqual(validateField('phone', '09893042483923832'), '');
    assert.notStrictEqual(validateField('phone', '0291234567'), '');
    assert.notStrictEqual(validateField('phone', '+593 99 123 4567'), '');
    assert.strictEqual(
      validateField('address', 'Av. Amazonas N24-03, Quito'),
      '',
    );
    assert.notStrictEqual(validateField('message', 'corto'), '');
  });

  test('motivo, entrega y consentimiento', function (assert) {
    assert.strictEqual(validateField('subject', 'Tallas'), '');
    assert.notStrictEqual(validateField('subject', 'Otro'), '');
    assert.strictEqual(validateField('deliveryMode', 'ENVIO'), '');
    assert.notStrictEqual(validateField('deliveryMode', 'RETIRO'), '');
    assert.notStrictEqual(validateField('consent', 'on', false), '');
    assert.strictEqual(validateField('consent', 'on', true), '');
  });
});
