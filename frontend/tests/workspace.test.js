import test from 'node:test';
import assert from 'node:assert/strict';
import { workspaceFor, allowedModule } from '../models/workspace.js';
import { workspaceHome, accountWelcome } from '../views/workspace.js';
import { invoiceList } from '../views/invoices.js';
import { loadInvoices } from '../models/invoices.js';
const user = role => ({ id: 1, name: '<script>Nombre</script>', email: 'prueba@example.test', roles: [role] });
test('Cada rol tiene herramientas y bienvenida propias; inventario no accede a facturación ni usuarios', () => {
  const admin = workspaceFor(user('admin')), manager = workspaceFor(user('gestor_pedidos')), inventory = workspaceFor(user('inventario'));
  assert.notEqual(admin.heading, manager.heading); assert.notEqual(manager.heading, inventory.heading);
  assert.equal(allowedModule(user('inventario'), 'facturas'), false); assert.equal(allowedModule(user('gestor_pedidos'), 'tablas'), false);
  assert.equal(allowedModule(user('admin'), 'posventa'), true);
  const html = workspaceHome(user('inventario'), inventory);
  assert.doesNotMatch(html, /<script>|data-open-invoice|user-management/); assert.match(html, /modulo=inventario/);
  assert.match(workspaceHome(user('admin'), admin), /id="user-management"/);
  assert.match(accountWelcome(user('user'), false), /Mis facturas/);
  assert.doesNotMatch(accountWelcome(user('user'), false), /MI ESPACIO DE TRABAJO/);
});
test('Facturas se presentan en USD y el modelo valida paginación e identificadores antes de renderizar', async t => {
  const oldFetch = globalThis.fetch; t.after(() => { globalThis.fetch = oldFetch; });
  const result = { data: [{ id: 1, orderId: 8, number: '<img onerror=x>', date: '2026-11-26', total: 3510, currency: 'USD', status: 'EMITIDA' }], pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } };
  globalThis.fetch = async url => { assert.match(url, /\/facturas\/mias\?page=1&limit=12$/); return new Response(JSON.stringify(result)); };
  const html = invoiceList(await loadInvoices(1, true), true);
  assert.doesNotMatch(html, /<img onerror/); assert.match(html, /data-open-invoice="1"/); assert.match(html, /35,10/);
  globalThis.fetch = async () => new Response(JSON.stringify({ ...result, data: [{ ...result.data[0], total: '35.10' }] }));
  await assert.rejects(loadInvoices(), /inválido/);
});
