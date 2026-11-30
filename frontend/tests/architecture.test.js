import test from 'node:test';
import assert from 'node:assert/strict';
import { storeAuth, clearAuth, session, accountKey } from '../models/session.js';
import { api } from '../models/api.js';
import { saveOrder, pendingOrderCode } from '../models/orders.js';
import { beginOperation, pendingOperation, finishOperation } from '../models/operation-state.js';
import { toCents, csv } from '../models/business-data.js';
import { printTable, dataTable } from '../views/business.js';
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const login = id => storeAuth({ token: 'test-' + id, expiresIn: 600, usuario: { id, roles: ['admin'], name: 'Prueba' } });
function isolated(t) {
  const oldStorage = globalThis.sessionStorage, oldFetch = globalThis.fetch, values = new Map();
  globalThis.sessionStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  globalThis.fetch = async () => { throw new Error('Transporte no configurado en esta prueba'); };
  t.after(() => { globalThis.fetch = oldFetch; if (oldStorage) globalThis.sessionStorage = oldStorage; else delete globalThis.sessionStorage; });
  login(1); return values;
}
test('Reintentos de operaciones se restauran, separan cuentas y conservan clave ante errores inciertos', t => {
  isolated(t);
  const values = { lotId: '2', quantity: '1', reason: 'Conteo físico' };
  const first = beginOperation('adjust', values, []);
  assert.equal(beginOperation('adjust', values, []).key, first.key);
  assert.throws(() => beginOperation('adjust', { ...values, quantity: '2' }, []), /sin confirmar/);
  for (const status of [0, 401, 429, 500]) { finishOperation(first, { status }); assert.equal(pendingOperation('adjust').key, first.key); }
  clearAuth(); login(2); assert.equal(pendingOperation('adjust'), null);
  const other = beginOperation('adjust', values, []); assert.notEqual(other.key, first.key);
  finishOperation(other); login(1); assert.equal(pendingOperation('adjust').key, first.key);
  finishOperation(first); assert.equal(pendingOperation('adjust'), null);
  const rejected = beginOperation('adjust', values, []); finishOperation(rejected, {status:409}); assert.equal(pendingOperation('adjust'), null);
  assert.equal(beginOperation('open-invoice', {}, []), null);
});
test('Pedidos y comprobantes usan claves privadas por cuenta; no se reutiliza el legado sin dueño', async t => {
  const values = isolated(t); values.set('urban-api-pending-order', JSON.stringify({ token: 'a'.repeat(48) }));
  const input = [{ id: 1, size: 'M', color: 'Gris', quantity: 1 }];
  await assert.rejects(saveOrder(input, '', { name: 'Prueba' }), error => error.status === 0);
  const first = pendingOrderCode(); assert.ok(first); assert.notEqual(first, 'a'.repeat(48));
  clearAuth(); login(2); assert.equal(pendingOrderCode(), ''); assert.equal(accountKey('urban-order-token'), 'urban-order-token:2');
  await assert.rejects(saveOrder(input, '', { name: 'Prueba' }), error => error.status === 0); assert.notEqual(pendingOrderCode(), first);
  login(1); assert.equal(pendingOrderCode(), first);
});
test('Un 401 tardío conserva la sesión de una cuenta posterior', async t => {
  isolated(t); let resolve;
  globalThis.fetch = () => new Promise(done => { resolve = done; });
  const pending = api.get('/auth/me'); login(2); resolve(json({}, 401));
  await assert.rejects(pending, error => error.status === 401); assert.equal(session().user.id, 2);
});
test('Dinero exacto, CSV protegido y renderizado escapado sin alterar unidades de almacenamiento', () => {
  assert.equal(toCents('35.10'), 3510); assert.equal(toCents('0.01'), 1);
  for (const bad of ['', '-1', '1.001', 'NaN', 'Infinity', '1e4']) assert.throws(() => toCents(bad));
  assert.match(csv([{ value: ' =HYPERLINK("x")' }]), /' =HYPERLINK/);
  const html = printTable('<script>x</script>', 'fecha', [{ precioVenta: '35', nombre: '<img onerror=x>' }]);
  assert.doesNotMatch(html, /<script>|<img onerror/); assert.match(html, /<td>35<\/td>/); assert.match(dataTable([{ id: 1 }]), /tabindex="0"/);
});
