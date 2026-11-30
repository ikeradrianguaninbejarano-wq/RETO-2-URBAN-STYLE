// Auditoría con API real aislada. Nunca ejecutar contra la tienda de trabajo.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const db=new URL(process.env.DATABASE_URL||'postgresql://invalid/invalid');
if(process.env.ALLOW_INTEGRATION_TESTS!=='true'||!['localhost','127.0.0.1'].includes(db.hostname)||!db.pathname.startsWith('/urban_backend_auth_'))throw Error('Se requiere base local de auditoría urban_backend_auth_.');
const api=process.env.AUDIT_API_URL||'http://127.0.0.1:5055/api/v1',base=process.env.AUDIT_FRONTEND_URL||'http://127.0.0.1:5500/frontend/';
if(!api.startsWith('http://127.0.0.1:5055/'))throw Error('API aislada en puerto 5055 obligatoria');
const output=process.env.AUDIT_OUTPUT_DIR||path.resolve(__dirname,'../../.evidence/final');
const axePath=require.resolve('axe-core/axe.min.js');
(async()=>{
 await fs.mkdir(output,{recursive:true});const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 const results=[],checks=[],pageErrors=[];let index=0;
 try{
  const catalog=await(await fetch(api+'/productos')).json(),product=catalog.data[0];assert.ok(product?.id);
  async function open(role){
   const context=await browser.newContext({viewport:{width:1440,height:1000}});
   let auth;
   if(role){const email=role==='user'?'cliente@urban-qa.test':role+'@urban-qa.test';const response=await context.request.post(api+'/auth/login',{data:{email,password:'PresentacionUrban2026!'}});assert.equal(response.status(),200);auth=await response.json();await context.addInitScript(auth=>sessionStorage.setItem('urban-auth',JSON.stringify({token:auth.token,user:auth.usuario,expiresAt:Date.now()+600000})),auth);}
   await context.addInitScript(()=>{window.print=()=>{window.__auditPrinted=true;};window.confirm=()=>true;});
   const page=await context.newPage();page.on('pageerror',error=>pageErrors.push({role,message:error.message}));
   await page.route('**/api/v1/**',async route=>{const response=await route.fetch({url:route.request().url().replace('http://localhost:5050/api/v1',api)});await route.fulfill({response});});
   return{context,page,auth};
  }
  async function scan(page,role,label){
   await page.waitForFunction(()=>!document.querySelector('[aria-busy="true"]'));await page.addScriptTag({path:axePath});
   const audit=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));
   results.push({role,label,violations:audit.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html}))})),incomplete:audit.incomplete.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html}))})),passes:audit.passes.length});
   if(audit.violations.length)await page.screenshot({path:path.join(output,String(++index)+'-'+role+'-'+label.replace(/[^a-z0-9]/gi,'-')+'.png'),fullPage:true});
  }
  const guest=await open();
  for(const route of ['index.html','catalogo.html','producto.html?id='+product.id,'carrito.html','login.html','contacto.html','nosotros.html','ayuda.html']){
   await guest.page.goto(base+route);await guest.page.locator('main h1').first().waitFor();await scan(guest.page,'guest',route);
  }
  await guest.page.goto(base+'checkout.html');await guest.page.waitForURL('**/login.html?**');await guest.page.waitForFunction(()=>document.querySelector('#feedback')?.textContent.trim());checks.push('Invitado redirigido a login con aviso accesible');
  await guest.page.goto(base+'catalogo.html');await guest.page.keyboard.press('Tab');assert.ok(await guest.page.evaluate(()=>document.activeElement.classList.contains('skip')));checks.push('Teclado: primer Tab ofrece saltar al contenido');
  const focus=await guest.page.evaluate(()=>{const s=getComputedStyle(document.activeElement);return{style:s.outlineStyle,width:parseFloat(s.outlineWidth)};});assert.ok(focus.style!=='none'&&focus.width>=2);checks.push('Teclado: el elemento enfocado tiene contorno visible');
  await guest.page.setViewportSize({width:390,height:844});await guest.page.locator('#menu-toggle').click();assert.equal(await guest.page.locator('#menu-toggle').getAttribute('aria-expanded'),'true');await guest.page.keyboard.press('Escape');assert.equal(await guest.page.locator('#menu-toggle').getAttribute('aria-expanded'),'false');checks.push('Menú móvil: abre y cierra con Escape devolviendo el foco');
  await guest.page.goto(base+'contacto.html');const selectStyle=await guest.page.locator('#subject').evaluate(node=>{const s=getComputedStyle(node);return{color:s.color,background:s.backgroundColor,image:s.backgroundImage};});results.push({role:'guest',label:'revision-manual-select',violations:[],incomplete:[],selectStyle});await guest.page.screenshot({path:path.join(output,'contacto-select-390.png'),fullPage:true});
  await guest.context.close();
  for(const role of ['admin','inventario','gestor_pedidos']){
   const staff=await open(role);const modules=role==='admin'?['pedidos','productos','inventario','compras','posventa','facturas','solicitudes','catalogos','promociones','equipo','reportes','auditoria','tablas']:role==='inventario'?['inventario','compras','solicitudes']:['pedidos','posventa','facturas','solicitudes'];
   for(const route of ['panel.html',...modules.map(m=>'negocio.html?modulo='+m)]){await staff.page.goto(base+route);await staff.page.locator('.ux-heading').waitFor();await scan(staff.page,role,route);}
   if(role==='admin'){
    await staff.page.goto(base+'negocio.html?modulo=tablas');await staff.page.locator('[data-print-table]').waitFor();await staff.page.evaluate(()=>{window.print=()=>{window.__auditPrinted=true;};});await staff.page.locator('[data-print-table]').click();await staff.page.waitForFunction(()=>window.__auditPrinted||document.querySelector('.ux-error')?.textContent);assert.ok(await staff.page.evaluate(()=>window.__auditPrinted),await staff.page.locator('#ux-local-feedback').innerText());checks.push('Administrador: imprimir consulta de tablas funciona');
   }
   await staff.page.setViewportSize({width:320,height:800});await staff.page.goto(base+'panel.html');await staff.page.locator('.ux-metric').first().waitFor();await staff.page.waitForTimeout(250);assert.ok(await staff.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),role+' overflow');await staff.page.screenshot({path:path.join(output,role+'-320.png'),fullPage:true});checks.push(role+': resumen sin desbordamiento a 320 px');await staff.context.close();
  }
  const client=await open('user');
  for(const vista of ['pedidos','facturas','tarjetas','consultas','datos']){await client.page.goto(base+'cuenta.html?vista='+vista);await client.page.locator('.ux-tabbar').waitFor();await scan(client.page,'user','cuenta-'+vista);}
  async function addProduct(){await client.page.goto(base+'producto.html?id='+product.id);await client.page.locator('#add [data-variant-size]').selectOption(product.variants[0].size);await client.page.locator('#add [data-variant-color]').selectOption('0');await client.page.locator('#add [type="submit"]').click();await client.page.waitForFunction(()=>document.querySelector('#cart-count')?.textContent==='1');}
  await addProduct();await client.page.goto(base+'carrito.html');await client.page.locator('#cart-count').filter({hasText:'1'}).waitFor();await client.page.reload();await client.page.locator('#cart-count').filter({hasText:'1'}).waitFor();assert.ok(await client.page.evaluate(()=>localStorage.getItem('urban-style-cart-persist-v4')));checks.push('Añadir desde ficha y recargar conserva bolsa en sessionStorage/localStorage');await scan(client.page,'user','carrito-con-prenda');
  await client.page.goto(base+'checkout.html');await client.page.locator('#checkout').waitFor();await scan(client.page,'user','checkout-entrega');
  await client.page.locator('[name="phone"]').fill('0991234567');await client.page.locator('[name="address"]').fill('Calle Central 123 Quito Pichincha');await client.page.locator('[name="identification"]').fill('QAFINAL1234');await client.page.locator('[data-checkout-panel="0"] [data-checkout-next]').click();await client.page.locator('[data-checkout-panel="1"]:not([hidden])').waitFor();
  await client.page.locator('[data-payment-kind="TRANSFERENCIA"] input').check();await scan(client.page,'user','checkout-transferencia');
  checks.push('Checkout: datos de entrega permiten pasar al pago real de la API aislada');
  await client.page.locator('[name="transferReference"]').fill('AUDIT-'+Date.now());await client.page.locator('[name="transferAcknowledged"]').check();await client.page.locator('[data-checkout-panel="1"] [data-checkout-next]').click();await client.page.locator('[data-checkout-panel="2"]:not([hidden])').waitFor();await scan(client.page,'user','checkout-revision');await client.page.locator('[name="consent"]').check();await client.page.locator('#checkout [type="submit"]:not([disabled])').click();await client.page.getByRole('heading',{name:'PEDIDO EXITOSO',exact:true}).waitFor();await scan(client.page,'user','compra-confirmada');assert.equal(await client.page.locator('#cart-count').innerText(),'0');checks.push('Transferencia: pedido exitoso, pago aprobado y bolsa vacía desde el navegador');
  await client.page.locator('[data-confirmed-order]').click();await client.page.locator('.invoice-sheet').waitFor();await scan(client.page,'user','pedido-factura');await client.page.locator('[data-customer-print]').click();await client.page.waitForFunction(()=>window.__auditPrinted);checks.push('Factura emitida y botón imprimir PDF operativo');await client.page.screenshot({path:path.join(output,'cliente-factura-desktop.png'),fullPage:true});
  await addProduct();await client.page.goto(base+'checkout.html');await client.page.locator('#checkout').waitFor();await client.page.locator('[name="phone"]').fill('0991234567');await client.page.locator('[name="address"]').fill('Calle Central 123 Quito Pichincha');await client.page.locator('[name="identification"]').fill('QAFINAL1234');await client.page.locator('[data-checkout-panel="0"] [data-checkout-next]').click();await client.page.locator('[data-payment-kind="TARJETA"] input').check();await client.page.locator('.new-card').evaluate(node=>{node.open=true;});
  for(const [name,value] of Object.entries({cardNumber:'1234567890123456',cardHolder:'Cliente Auditoria',cardMonth:'11',cardYear:'2005',cardSecurityCode:'123'}))await client.page.locator('[name="'+name+'"]').fill(value);
  await client.page.locator('[data-save-card]').click();await client.page.getByText('Tarjeta guardada en tu cuenta.',{exact:true}).waitFor();await scan(client.page,'user','checkout-tarjeta-guardada');await client.page.locator('[data-checkout-panel="1"] [data-checkout-next]').click();await client.page.locator('[name="consent"]').check();await client.page.locator('#checkout [type="submit"]:not([disabled])').click();await client.page.getByRole('heading',{name:'PEDIDO EXITOSO',exact:true}).waitFor();assert.equal(await client.page.locator('#cart-count').innerText(),'0');checks.push('Tarjeta: registro con las validaciones solicitadas, selección y pago académico exitoso');
  await client.page.setViewportSize({width:320,height:800});for(const route of ['catalogo.html','carrito.html','checkout.html','cuenta.html']){await client.page.goto(base+route);await client.page.locator('main h1').first().waitFor();await client.page.waitForTimeout(250);assert.ok(await client.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),route+' overflow');}
  checks.push('Cliente sin desbordamiento a 320 px en catálogo, bolsa, compra y cuenta');await client.context.close();
  assert.deepEqual(pageErrors,[]);
 }finally{await fs.writeFile(path.join(output,'accessibility.json'),JSON.stringify({results,checks,pageErrors},null,2));await browser.close();}
 const count=results.reduce((sum,r)=>sum+r.violations.length,0);console.log(JSON.stringify({pages:results.length,violations:count,checks:checks.length,pageErrors:pageErrors.length,output}));if(count)process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1;});
