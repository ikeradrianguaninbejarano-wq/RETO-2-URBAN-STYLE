import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const db=new URL(process.env.DATABASE_URL||'postgresql://invalid/invalid');
if(process.env.ALLOW_INTEGRATION_TESTS!=='true'||!['127.0.0.1','localhost'].includes(db.hostname)||db.port!=='55441'||!db.pathname.startsWith('/urban_backend_auth_'))throw Error('Solo base local aislada en 55441.');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),backend=fileURLToPath(new URL('../../../Urban_Style_Backend_Reto2/server/',import.meta.url));
const origin='http://127.0.0.1:5500',api='http://127.0.0.1:5053/api/v1';
const server=spawn(process.execPath,['server.js'],{cwd:backend,windowsHide:true,env:{...process.env,PORT:'5053',NODE_ENV:'test',JWT_SECRET:'staff-layout-test-secret-'.repeat(4),CORS_ORIGINS:origin},stdio:'ignore'});
const evidence=path.join(root,'.evidence','workspace');await fs.mkdir(evidence,{recursive:true});
let browser;const errors=[],results=[];
try{
  let ready=false;for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:5053/salud')).ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,200));}assert.ok(ready);
  browser=await chromium.launch({channel:'msedge',headless:true});
  for(const role of ['admin','gestor_pedidos','inventario','user']){
    const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.grantPermissions(['local-network-access'],{origin});
    const login=await context.request.post(api+'/auth/login',{data:{email:role==='user'?'cliente-negocio@example.test':`negocio-${role}@example.test`,password:role==='user'?'ClienteNegocioSegura123':'PruebaNegocioSegura123'}});assert.equal(login.status(),200);const auth=await login.json();
    await context.addInitScript(auth=>sessionStorage.setItem('urban-auth',JSON.stringify({token:auth.token,user:auth.usuario,expiresAt:Date.now()+auth.expiresIn*1000})),auth);
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};
    await context.route(origin+'/**',async route=>{
      const name=new URL(route.request().url()).pathname;
      if(name==='/models/config.js')return route.fulfill({contentType:'text/javascript',body:`export const API_BASE_URL=${JSON.stringify(api)};export const API_TIMEOUT_MS=35000;`});
      const file=path.resolve(root,'.'+name);if(!file.startsWith(root))return route.fulfill({status:403});
      try{return route.fulfill({contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)});}catch{return route.fulfill({status:404});}
    });
    const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
    if(role==='user'){
      await page.goto(origin+'/cuenta.html');await page.locator('#my-orders').waitFor();assert.equal(await page.locator('.staff-sidebar,.staff-session').count(),0);assert.equal(await page.locator('.desktop-nav,.bag-link').count(),2);assert.equal(await page.locator('footer').count(),1);
      await page.goto(origin+'/catalogo.html');await page.locator('.product-card').first().waitFor();assert.equal(await page.locator('.staff-sidebar').count(),0);results.push('Cliente conserva navegación, carrito y diseño');await context.close();continue;
    }
    await page.goto(origin+'/panel.html');await page.locator('.workspace-card').first().waitFor();await page.waitForFunction(()=>document.querySelector('#panel-content')?.textContent&&!document.querySelector('#panel-content')?.textContent.includes('Cargando'));
    assert.equal(await page.locator('.staff-sidebar').count(),1);assert.equal(await page.locator('.workspace-sidebar,.desktop-nav,.navigation,footer').count(),0);assert.equal(await page.locator('[data-session-logout]').count(),1);
    assert.equal(await page.locator('[data-staff-module="facturas"]').count(),role==='inventario'?0:1);
    const geometry=await page.evaluate(()=>{const menu=document.querySelector('.staff-sidebar').getBoundingClientRect(),content=document.querySelector('main').getBoundingClientRect(),logout=document.querySelector('[data-session-logout]').getBoundingClientRect();return {right:menu.right,left:menu.left,logoutInMenu:document.querySelector('.staff-sidebar').contains(document.querySelector('[data-session-logout]')),contentLeft:content.left,contentRight:content.right,logoutX:logout.x,logoutBottom:logout.bottom,width:innerWidth,height:innerHeight};});
    assert.equal(geometry.left,0);assert.ok(geometry.contentLeft>=geometry.right-1);assert.ok(Math.abs(geometry.contentRight-geometry.width)<2);assert.ok(geometry.logoutInMenu);assert.ok(geometry.logoutX<geometry.right&&geometry.logoutBottom>geometry.height-80);
    await page.screenshot({path:path.join(evidence,role+'-desktop.png'),fullPage:true,animations:'disabled'});
    for(const width of [320,390,768]){
      await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),role+' overflow '+width);
      await page.locator('.staff-menu-toggle').click();await page.locator('.staff-sidebar').waitFor({state:'visible'});assert.equal(await page.locator('.staff-sidebar').evaluate(el=>el.inert),false);await page.keyboard.press('Escape');assert.equal(await page.locator('.staff-menu-toggle').getAttribute('aria-expanded'),'false');assert.equal(await page.locator('.staff-sidebar').evaluate(el=>el.inert),true);
      await page.locator('.staff-menu-toggle').click();await page.locator('.staff-menu-close').click();assert.equal(await page.locator('.staff-menu-toggle').getAttribute('aria-expanded'),'false');
    }
    await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(evidence,role+'-mobile.png'),fullPage:true,animations:'disabled'});
    await page.setViewportSize({width:1440,height:1000});await page.locator('.workspace-card').first().click();await page.locator('#business-results').waitFor();await page.waitForFunction(()=>document.querySelector('#business-content')?.getAttribute('aria-busy')==='false');
    assert.equal(await page.locator('.business-tabs,.workspace-back,.workspace-sidebar').count(),0);assert.equal(await page.locator('.staff-sidebar').count(),1);
    for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Módulo '+role+' '+width);}
    await page.goto(origin+'/cuenta.html');await page.locator('.account-welcome h1').waitFor();assert.equal(await page.locator('#my-orders').count(),0);assert.equal(await page.locator('.staff-session [data-session-logout]').count(),1);
    await context.clearCookies(); // New context below is used to observe real logout without session seeding.
    results.push(role+': menú a izquierda, contenido integrado y salida dentro de la barra lateral abajo; móvil y módulos');await context.close();
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({results,errors,evidence}));
}finally{if(browser)await browser.close();server.kill();}
