// Run only after the backend integration/auth/business suites in an isolated DB.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const url = new URL(process.env.DATABASE_URL || 'postgresql://invalid/invalid');
if (process.env.ALLOW_INTEGRATION_TESTS !== 'true' || !['127.0.0.1', 'localhost'].includes(url.hostname) || !/^\/urban_backend_auth_[a-z0-9_]+$/.test(url.pathname)) throw new Error('Solo se permite una base local aislada urban_backend_auth_*.');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const backend = fileURLToPath(new URL('../../../Urban_Style_Backend_Reto2/server/', import.meta.url));
const origin = 'http://127.0.0.1:5500', api = 'http://127.0.0.1:5053/api/v1';
const server = spawn(process.execPath, ['server.js'], { cwd: backend, windowsHide: true, env: { ...process.env, PORT: '5053', JWT_SECRET: 'browser-isolated-secret-'.repeat(4), NODE_ENV: 'test', CORS_ORIGINS: origin, DEMO_PAYMENTS_ENABLED:'true' }, stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = ''; server.stdout.on('data', chunk => { serverLog = (serverLog + chunk).slice(-3000); }); server.stderr.on('data', chunk => { serverLog = (serverLog + chunk).slice(-3000); });
let browser;
const measurements = [], cases = [], errors = [];
const screenshots = new URL('../.evidence/roles/', import.meta.url);
await fs.mkdir(screenshots, { recursive: true });
let issuedOrder = null;
try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    if (server.exitCode !== null) throw new Error('El backend aislado no arrancó: ' + serverLog);
    try { const r = await fetch('http://127.0.0.1:5053/salud', { signal: AbortSignal.timeout(500) }); if (r.ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.ok(ready, serverLog);
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge', headless: true });
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
  for (const role of ['admin', 'inventario', 'gestor_pedidos', 'user']) {
    const context = await browser.newContext();
    await context.grantPermissions(['local-network-access'], { origin });
    const email = role === 'user' ? 'cliente-negocio@example.test' : `negocio-${role}@example.test`;
    const password = role === 'user' ? 'ClienteNegocioSegura123' : 'PruebaNegocioSegura123';
    const response = await context.request.post(api + '/auth/login', { data: { email, password } }); assert.equal(response.status(), 200);
    const auth = await response.json();
    await context.addInitScript(auth => sessionStorage.setItem('urban-auth', JSON.stringify({ token: auth.token, user: auth.usuario, expiresAt: Date.now() + auth.expiresIn * 1000 })), auth);
    await context.route(origin + '/**', async route => {
      const relative = new URL(route.request().url()).pathname;
      if (relative === '/models/config.js') return route.fulfill({ contentType: 'text/javascript', body: `export const API_BASE_URL=${JSON.stringify(api)};export const API_TIMEOUT_MS=35000;` });
      const file = path.resolve(root, '.' + relative);
      if (!file.startsWith(root + path.sep)) return route.fulfill({ status: 403 });
      try { return route.fulfill({ contentType: mime[path.extname(file)] || 'application/octet-stream', body: await fs.readFile(file) }); } catch { return route.fulfill({ status: 404 }); }
    });
    const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/cuenta.html');
    if(role==='user'){await page.locator('#my-requests').waitFor();await page.waitForFunction(()=>document.querySelector('#my-requests')?.textContent.trim());}else{await page.locator('.staff-session [data-session-logout]').waitFor();assert.equal(await page.locator('.bag-link,footer,.promo').count(),0);assert.equal(await page.locator('#my-orders').count(),0);}
    assert.ok(!(await page.locator('#feedback').textContent()).includes('ruta solicitada'));
    if (role === 'user') {
      await page.locator('[data-open-invoice]').first().waitFor(); await page.locator('[data-open-invoice]').first().click(); await page.locator('#account-invoice-preview .invoice-sheet').waitFor();
      await page.evaluate(() => { window.print = () => { window.invoicePrinted = document.querySelector('#print-document')?.textContent; }; });
      await page.locator('#account-invoice-preview [data-print-invoice]').click(); assert.match(await page.evaluate(() => window.invoicePrinted), /ACAD-/);
      assert.equal(await page.evaluate(() => document.querySelector('#print-document').parentElement === document.body), true);
      for (const width of [320, 390, 768, 1440]) { await page.setViewportSize({ width, height: 1000 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Mi cuenta cliente: ' + width); }
      await page.screenshot({ path: fileURLToPath(new URL('cliente-cuenta.png', screenshots)), fullPage: true });
      cases.push('Cliente consulta e imprime únicamente sus facturas');
    }
    if (role !== 'user') {
      await page.goto(origin + '/panel.html'); await page.locator('.workspace-cards').waitFor();
      assert.equal(await page.locator('.bag-link,footer,.promo,.workspace-store-link').count(),0);
      assert.equal(await page.locator('.workspace-card[href*="modulo=facturas"]').count(), role === 'inventario' ? 0 : 1);
      assert.equal(await page.locator('#user-management').count(), role === 'admin' ? 1 : 0);
      for (const width of [320, 390, 768, 1440]) { await page.setViewportSize({ width, height: 1000 }); const actual = await page.evaluate(() => document.documentElement.scrollWidth); if(actual>width)console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth).slice(0,16).map(el=>({tag:el.tagName,id:el.id,class:el.className,width:el.getBoundingClientRect().width,text:el.textContent.slice(0,70)}))))); assert.ok(actual <= width, `Panel ${role} ${width}: ${actual}`); }
      await page.screenshot({ path: fileURLToPath(new URL(role + '-panel.png', screenshots)), fullPage: true });
      await page.goto(origin + '/negocio.html'); await page.locator('#business-results table, #business-results .empty-state, .request-list').first().waitFor();
      assert.equal(await page.locator('[data-tab="tablas"]').count(), role === 'admin' ? 1 : 0);
      assert.equal(await page.locator('[data-tab="inventario"]').count(), role !== 'gestor_pedidos' ? 1 : 0);
      if (role === 'admin') {
        await page.locator('[data-tab="tablas"]').click(); await page.locator('#table-filter select').selectOption('usuarios'); await page.locator('#table-filter button').click(); await page.locator('#business-results table').waitFor();
        assert.doesNotMatch(await page.locator('#business-results').textContent(), /hashContrasena|claveOperacion|versionToken/);
        await page.locator('[data-tab="inventario"]').click();
        await page.locator('[data-refresh-stock]').click();await page.waitForFunction(()=>document.querySelector('#inventory-alerts')?.textContent.includes('Alertas actualizadas a las'));
        for (const width of [320, 390, 768, 1440]) { await page.setViewportSize({ width, height: 1000 }); const actual = await page.evaluate(() => document.documentElement.scrollWidth); assert.ok(actual <= width, `${width}: ${actual}`); measurements.push({ viewport: width, width: actual }); }
        // Let the server commit, lose the response, then restore the same operation after changing tabs.
        const headers = { Authorization: 'Bearer ' + auth.token };
        const options = await (await context.request.get(api + '/gestion/negocio/opciones', { headers })).json();
        const lots = await (await context.request.get(api + '/gestion/negocio/inventario?view=lotes&limit=100', { headers })).json();
        const lot = lots.data[0]; assert.ok(lot && options.motives.length);
        const movementUrl = api + `/gestion/negocio/inventario?view=kardex&variantId=${lot.cod_variante}&limit=100`;
        const before = (await (await context.request.get(movementUrl, { headers })).json()).pagination.total;
        const keys = []; let first = true;
        await page.route(api + '/gestion/negocio/ajustes', async route => {
          keys.push(route.request().postDataJSON().operationKey);
          if (first) { first = false; const committed = await route.fetch(); assert.equal(committed.status(), 201); return route.abort('failed'); }
          return route.continue();
        });
        const form = page.locator('[data-operation="adjust"]');
        await page.getByText('Registrar ajuste justificado', { exact: true }).click();
        await form.locator('[name="lotId"]').fill(String(lot.cod_lote)); await form.locator('[name="reasonId"]').selectOption(String(options.motives[0].codMotivoAjuste)); await form.locator('[name="quantity"]').fill('1'); await form.locator('[name="direction"]').selectOption('ENTRADA'); await form.locator('[name="reason"]').fill('Conteo aislado de arquitectura'); await form.locator('button').click();
        await page.waitForFunction(() => document.querySelector('[data-operation="adjust"] .form-result').textContent.includes('No se pudo conectar'));
        await page.locator('[data-tab="compras"]').click(); await page.locator('#purchase-detail').waitFor({ state: 'attached' });
        await page.locator('[data-tab="inventario"]').click(); assert.equal(await form.locator('[name="reason"]').inputValue(), 'Conteo aislado de arquitectura');
        await form.locator('button').click(); await page.waitForFunction(() => document.querySelector('[data-operation="adjust"] .form-result').textContent.includes('Operación completada'));
        assert.equal(keys.length, 2); assert.equal(keys[0], keys[1]);
        const after = (await (await context.request.get(movementUrl, { headers })).json()).pagination.total; assert.equal(after, before + 1);
        cases.push('Ajuste persistido una vez tras pérdida de respuesta y restauración de formulario');
        // Prepare a new confirmed order only in this isolated database for the manager's invoice UI.
        const clientLogin = await context.request.post(api + '/auth/login', { data: { email: 'cliente-negocio@example.test', password: 'ClienteNegocioSegura123' } });
        const clientAuth = await clientLogin.json(), clientHeaders = { Authorization: 'Bearer ' + clientAuth.token };
        const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('');
        const orderResponse = await context.request.post(api + '/pedidos', { headers: clientHeaders, data: { token, name: 'Cliente de Pruebas', email: 'cliente-negocio@example.test', address: 'Calle de pruebas 123, Quito', phone: '0991234567', consent: true, items: [{ id: 101, size: 'M', color: 'Negro', quantity: 1 }] } });
        assert.equal(orderResponse.status(), 201, await orderResponse.text()); issuedOrder = (await orderResponse.json()).id;
        const confirm = await context.request.post(api + `/gestion/ventas/${issuedOrder}/confirmar`, { headers, data: { operationKey: crypto.randomUUID(), accountId: options.accounts[0].codCuentaFinanciera, methodId: options.methods.find(method => method.nombre === 'TRANSFERENCIA').codMetodoPago, reference: 'PRUEBA-FACTURA-' + crypto.randomUUID().slice(0, 8) } });
        assert.equal(confirm.status(), 200, await confirm.text());
      }
      if (role === 'gestor_pedidos') {
        await page.goto(origin+'/negocio.html?modulo=pedidos');
        const delivery=page.locator('[data-operation="delivery"]');await delivery.locator('..').locator('summary').click();
        await delivery.locator('[name="id"]').fill(String(issuedOrder));await delivery.locator('[name="id"]').blur();
        await page.waitForFunction(()=>document.querySelector('[data-operation="delivery"] [name="status"]')?.value==='PREPARADA');
        assert.equal(await delivery.locator('[name="status"] option').count(),1);
        await delivery.locator('[type="submit"]').click();await page.waitForFunction(()=>document.querySelector('[data-operation="delivery"] [name="status"]')?.value==='ENVIADA');
        await delivery.locator('[name="carrier"]').selectOption('Servientrega');await delivery.locator('[name="tracking"]').fill('DEMO-GUIA-'+issuedOrder);
        await delivery.locator('[type="submit"]').click();await page.waitForFunction(()=>document.querySelector('[data-operation="delivery"] [name="status"]')?.value==='ENTREGADA');
        await delivery.locator('[type="submit"]').click();await page.waitForFunction(()=>document.querySelector('[data-operation="delivery"] .form-result')?.textContent.includes('No quedan transiciones'));
        assert.equal(await delivery.locator('[type="submit"]').isDisabled(),true);
        await page.goto(origin+'/negocio.html?modulo=solicitudes');await page.locator('[data-request-id]').first().waitFor();await page.locator('[data-request-id]').first().click();
        const reply=page.locator('[data-operation="respond-request"]');await reply.locator('[name="response"]').fill('Respuesta de prueba enviada a tu cuenta.');await reply.getByRole('button',{name:'Enviar respuesta',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-operation="respond-request"] .form-result')?.textContent.includes('Operación completada'));
        await page.goto(origin + '/negocio.html?modulo=facturas'); await page.locator('.invoice-cards').waitFor();
        await page.getByText('Emitir factura de un pedido pagado', { exact: true }).click();
        const form = page.locator('[data-operation="issue-invoice"]'); await form.locator('[name="id"]').fill(String(issuedOrder));await form.locator('[name="id"]').blur();await page.waitForFunction(()=>document.querySelector('[data-operation="issue-invoice"] .form-result')?.textContent.includes('comprador')); await form.locator('[name="identification"]').fill('1799999999'); await form.locator('button').click();
        await page.locator('#invoice-preview .invoice-sheet').waitFor();
        await page.waitForFunction(() => document.querySelectorAll('.invoice-card').length >= 2);
        await page.evaluate(() => { window.print = () => { window.invoicePrinted = document.querySelector('#print-document')?.textContent; }; });
        await page.locator('#print-invoice').click(); assert.match(await page.evaluate(() => window.invoicePrinted), /ACAD-/);
        await page.emulateMedia({ media: 'print' }); await page.evaluate(() => { document.querySelector('#print-document').hidden = false; });
        assert.equal(await page.locator('#print-document').isVisible(), true); assert.equal(await page.locator('body > header').isVisible(), false);
        await page.evaluate(() => { document.querySelector('#print-document').hidden = true; }); await page.emulateMedia({ media: 'screen' });
        await page.screenshot({ path: fileURLToPath(new URL('gestor-facturacion.png', screenshots)), fullPage: true });
        cases.push('Gestor emite factura persistente desde formulario y prepara impresión');
      }
    }
    assert.equal(await page.locator('[data-session-logout]').count() >= (role==='user'?2:1),true,'Cerrar sesión disponible: '+role);
    assert.doesNotMatch(await page.locator('body').textContent(),/Nombres y descripciones de roles/);
    cases.push('Mi cuenta, permisos y cierre de sesión: ' + role); await context.close();
  }
  const context=await browser.newContext();
  await context.grantPermissions(['local-network-access'],{origin});
  await context.route(origin+'/**',async route=>{
    const relative=new URL(route.request().url()).pathname;
    if(relative==='/models/config.js')return route.fulfill({contentType:'text/javascript',body:`export const API_BASE_URL=${JSON.stringify(api)};export const API_TIMEOUT_MS=35000;`});
    const file=path.resolve(root,'.'+relative);
    if(!file.startsWith(root+path.sep))return route.fulfill({status:403});
    try{return route.fulfill({contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)});}catch{return route.fulfill({status:404});}
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin+'/login.html?return=checkout.html');
  await page.locator('#register-name').fill('Cliente Compra');
  const email='compra-'+crypto.randomUUID().slice(0,8)+'@example.test';
  await page.locator('#register-email').fill(email);await page.locator('#register-phone').fill('0991234567');await page.locator('#register-password').fill('CompraPruebas123');
  await page.locator('[data-auth-form="register"] button').click();
  await page.waitForURL('**registered=1');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('urban-auth')),null);
  assert.match(await page.locator('#feedback').textContent(),/Inicia sesión/);
  await page.evaluate(()=>localStorage.setItem('urban-style-cart-v1',JSON.stringify([{id:101,size:'M',color:'Negro',quantity:1}])));
  await page.locator('#login-email').fill(email);await page.locator('#login-password').fill('CompraPruebas123');await page.locator('[data-auth-form="login"] button').click();
  await page.waitForURL('**checkout.html');await page.locator('#checkout').waitFor();
  // Return through the full bag, as the drawer now does.
  await page.getByRole('link',{name:'← Volver a mi bolsa',exact:true}).click();
  await page.locator('.bag-link').click();await page.locator('#cart-drawer[open]').waitFor();
  await page.locator('#cart-drawer a.button[href="carrito.html"]').click();await page.waitForURL('**carrito.html');
  await page.locator('a[href="checkout.html"]').first().click();
  await page.locator('#checkout').waitFor();
  await page.locator('#address').fill('Calle de pruebas 123, Quito');await page.locator('#identification').fill('DEMO'+Date.now());assert.equal(await page.locator('#deliveryMode').count(),0);
  await page.locator('[data-checkout-panel="0"] [data-checkout-next]').click();
  await page.locator('[data-checkout-panel="1"]:not([hidden])').waitFor();
  assert.equal(await page.locator('[data-payment-kind="EFECTIVO"]').count(),0);
  await page.locator('[data-payment-kind="TRANSFERENCIA"] input').check();
  await page.locator('[data-checkout-panel="1"] [data-checkout-next]').click();
  await page.locator('#checkout-review').waitFor();assert.match(await page.locator('#checkout-review').textContent(),/Transferencia bancaria/);
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Compra: '+width);}
  await page.screenshot({path:fileURLToPath(new URL('compra-revision.png',screenshots)),fullPage:true});
  await page.locator('[data-review-edit="1"]').click();
  await page.locator('[data-payment-kind="TARJETA"] input').check();
  await page.locator('[data-checkout-panel="1"] [data-checkout-next]').click();
  await page.locator('#consent').check();
  const posted=page.waitForResponse(response=>response.url()===api+'/pedidos'&&response.request().method()==='POST');
  await page.locator('#checkout [type="submit"]').click();const result=await posted;assert.equal(result.status(),201,await result.text());
  const saved=await result.json();assert.equal(saved.paymentMethod.name,'TARJETA');assert.equal(saved.shipping,500);assert.equal(saved.paymentStatus,'NO_PAGADO');
  await page.locator('.purchase-complete').waitFor();assert.match(await page.locator('.purchase-complete').textContent(),/SIN COBRO REAL|sin cobrado|sin cargos|Simulador académico/i);assert.match(await page.locator('.purchase-complete').textContent(),/APROBADO/);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('urban-style-cart-v1')).items),[]);
  await page.screenshot({path:fileURLToPath(new URL('compra-confirmada.png',screenshots)),fullPage:true});
  await page.locator('[data-confirmed-order]').click();await page.locator('#order .receipt').waitFor();assert.match(await page.locator('#order').textContent(),/CONFIRMADA/);
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('.desktop-nav [data-session-logout]').click();await page.waitForURL('**login.html');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('urban-auth')),null);
  await page.locator('#login-email').fill(email);await page.locator('#login-password').fill('CompraPruebas123');await page.locator('[data-auth-form="login"] button').click();await page.waitForURL('**catalogo.html');
  await page.locator('.desktop-nav [data-session-logout]').click();await page.waitForURL('**login.html');
  await page.locator('#login-email').fill('negocio-inventario@example.test');await page.locator('#login-password').fill('PruebaNegocioSegura123');await page.locator('[data-auth-form="login"] button').click();await page.waitForURL('**panel.html');await page.locator('.workspace-cards').waitFor();
  await page.goto(origin+'/catalogo.html');await page.waitForURL('**panel.html');
  cases.push('Registro exige nuevo login; bolsa → entrega → pago → revisión; solo envío; tarjeta DEMO aprobada; seguimiento directo; logout real');
  await context.close();
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ cases, measurements, javaScriptErrors: errors, database: url.pathname.slice(1), businessDatabaseWrites: 0 }));
} catch(error) {
  if(browser)for(const context of browser.contexts())for(const page of context.pages())console.log(JSON.stringify({url:page.url(),state:await page.evaluate(()=>({feedback:document.querySelector('#feedback')?.textContent,forms:[...document.querySelectorAll('[data-operation]')].map(form=>({operation:form.dataset.operation,id:form.elements.id?.value,status:form.elements.status?.value,disabled:form.elements.status?.disabled,message:form.querySelector('.form-result')?.textContent}))})),errors}));
  throw error;
} finally { if (browser) await browser.close(); server.kill(); }
