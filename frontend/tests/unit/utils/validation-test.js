import { module, test } from 'qunit';
import { validateField, patterns } from 'frontend/utils/validation';

module('Unit | Utils | validation (formularios)', function () {
  test('acepta nombres con tildes, guiones y apóstrofes', function (assert) {
    assert.true(patterns.name.test('José María Núñez-Peña'));
    assert.true(patterns.name.test("Ana O'Connor"));
    assert.false(patterns.name.test('<script>'));
  });

  test('valida correo, teléfono, dirección y mensaje', function (assert) {
    assert.strictEqual(validateField('email', 'iker@puce.edu.ec'), '');
    assert.notStrictEqual(validateField('email', 'iker@'), '');
    assert.strictEqual(validateField('phone', '+593 99 123 4567'), '');
    assert.notStrictEqual(validateField('phone', 'abc'), '');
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
    assert.notStrictEqual(validateField('consent', 'on', false), '');
    assert.strictEqual(validateField('consent', 'on', true), '');
  });
});
