// Interfaz real en Chromium con API controlada. Las autorizaciones reales se prueban en el backend.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root+path.sep)||!types[path.extname(file)]){res.writeHead(404).end();return;}res.setHeader('Content-Type',types[path.extname(file)]);res.end(await fs.readFile(file));}catch{res.writeHead(404).end();}});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
 try{
  async function accessible(page){
   await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const result=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}}));
   assert.deepEqual(result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[],'Accesibilidad automática');
  }
  async function open(role){
   const context=await browser.newContext(),user=role?{id:1,name:'Prueba',email:'prueba@example.test',roles:[role]}:null;
   if(user)await context.addInitScript(user=>sessionStorage.setItem('urban-auth',JSON.stringify({token:'fixture',user,expiresAt:Date.now()+600000})),user);
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/api/v1/**',async route=>{
    const url=new URL(route.request().url()),name=url.pathname.replace('/api/v1','');let body;
    if(name==='/auth/me')body={usuario:user};
    else if(name==='/gestion/negocio/opciones')body=Object.fromEntries(['categories','brands','sizes','colors','variants','suppliers','methods','accounts','motives','carriers','resources','productChoices'].map(key=>[key,[]]));
    else if(name==='/gestion/experiencia/resumen')body={orders:['admin','gestor_pedidos'].includes(role)?{waiting:0,preparation:0,prepared:0,shipped:0,refunds:0}:null,inventory:['admin','inventario'].includes(role)?{low:0,out:0,incoming:0,units:0}:null,requests:0};
    else body={data:[],pagination:{page:Number(url.searchParams.get('page')||1),limit:Number(url.searchParams.get('limit')||20),total:0,totalPages:0}};
    await route.fulfill({json:body});
   });return{context,page,errors};
  }
  const guest=await open();await guest.page.goto(base);await guest.page.getByRole('link',{name:'Iniciar sesión',exact:true}).first().waitFor();assert.equal(await guest.page.locator('#cart-count').innerText(),'0');assert.equal(await guest.page.getByRole('link',{name:'Mi cuenta',exact:true}).count(),0);await accessible(guest.page);assert.deepEqual(guest.errors,[]);await guest.context.close();
  for(const role of ['admin','gestor_pedidos','inventario']){
   const {context,page,errors}=await open(role);await page.goto(base+'panel.html');await page.locator('.ux-metric').first().waitFor();
   await accessible(page);const nav=page.locator('.staff-sidebar nav');
   if(role!=='admin')assert.equal(await nav.getByRole('link',{name:'Clientes y personal',exact:true}).count(),0);
   if(role==='gestor_pedidos')assert.equal(await nav.getByRole('link',{name:'Compras y recepciones',exact:true}).count(),0);
   if(role==='inventario')assert.equal(await nav.getByRole('link',{name:'Pedidos y entregas',exact:true}).count(),0);
   await page.locator('.ux-metric').first().click();await page.getByRole('link',{name:'Volver a Mi espacio',exact:true}).click();await page.locator('.ux-metric').first().waitFor();
   assert.ok(page.url().endsWith('panel.html'));assert.deepEqual(errors,[]);await context.close();console.log(role+': navegación y permisos visuales correctos');
  }
  console.log('Invitado: bolsa vacía y acceso a iniciar sesión. Chromium sin errores JavaScript.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
