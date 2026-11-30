import { requireSession, loginUrl } from './auth.js';
import { session, hasPermission } from '../models/session.js';
import { workspaceFor, allowedModule } from '../models/workspace.js';
import * as api from '../models/experience.js';
import * as business from '../models/business.js';
import * as users from '../models/users.js';
import { loadProduct, uploadManagedProductImage } from '../models/catalog.js';
import { api as transport } from '../models/api.js';
import { toCents, csv } from '../models/business-data.js';
import { beginOperation, finishOperation, pendingOperation } from '../models/operation-state.js';
import * as view from '../views/desk.js';
import { dataTable, reportView, forms, printTable } from '../views/business.js';
import { usersView } from '../views/users.js';
import { requestList } from '../views/operations-help.js';
import { invoiceList } from '../views/invoices.js';
import { loadInvoices } from '../models/invoices.js';
import { printDocument } from './print.js';
import { feedback } from './ui.js';

export async function desk() {
 const user=await requireSession('panel.html'); if(!user)return;
 if(!hasPermission(user,'panel')) { location.replace('cuenta.html'); return; }
 const workspace=workspaceFor(user),admin=user.roles.includes('admin');
 const root=document.querySelector('#panel-content')||document.querySelector('#business-root');
 const url=new URLSearchParams(location.search);
 let module=document.body.dataset.page==='panel.html'?'home':url.get('modulo')||workspace.tasks[0].id;
 if(module!=='home'&&!allowedModule(user,module))module=workspace.tasks[0].id;
 let page=1,selected=null,selectedKind='',detail=null,rows=[],filters=Object.fromEntries(['q','status','delivery','from','to','alert','active','role'].map(k=>[k,url.get(k)||''])),dirty=false,revision=0,kardexPage=1,metadata;
 if(/^\d+$/.test(url.get('id')||'')){selected=Number(url.get('id'));selectedKind={pedidos:'order',inventario:'variant',compras:'purchase',productos:'product'}[module]||'';}
 const notify=(message,error=false)=>{const box=root.querySelector('#ux-local-feedback');if(box){box.textContent=message;box.className=error?'ux-notice ux-error':'ux-notice';box.tabIndex=-1;box.focus({preventScroll:true});}else feedback(message,error);};
 async function options(){metadata=await business.options();return metadata;}
 await options();
 const setHtml=markup=>{root.innerHTML=(module!=='home'&&!selectedKind?view.workspaceBack():'')+markup;root.setAttribute('aria-busy','false');for(const form of root.querySelectorAll('[data-demo-order]')){for(const input of form.querySelectorAll('input,select,button'))input.disabled=true;}const heading=document.querySelector('#staff-page-title');if(heading)heading.textContent=module==='home'?'Mi espacio':workspace.tasks.find(t=>t.id===module)?.title||'Herramientas';};
 const listQuery=()=>({...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)),page,limit:20});
 const load=async()=>{
  const current=++revision;root.setAttribute('aria-busy','true');
  try {
   let markup='';
   if(selectedKind==='order') {detail=await business.orderDetail(selected);markup=view.orderDetail(detail,metadata,user);}
   else if(selectedKind==='variant'){
    const found=await api.variants({q:filters.q||'',page:1,limit:100});
    let variant=found.data.find(v=>v.id===selected);
    if(!variant)variant=await api.variant(selected);
    const [lots,kardex]=await Promise.all([business.inventory({view:'lotes',variantId:selected,page:1,limit:100}),business.inventory({view:'kardex',variantId:selected,page:kardexPage,limit:25})]);
    detail={variant,lots,kardex};markup=view.inventoryDetail(variant,lots,kardex,metadata);rows=kardex.data;
   }else if(selectedKind==='purchase'){
    const r=await api.purchase(selected),lots=await transport.get('/gestion/experiencia/compras/'+selected+'/lotes');detail=r;markup=view.purchaseDetail(r,metadata,admin,lots.data);
   }else if(selectedKind==='product'){
    const p=await transport.get('/gestion/experiencia/productos/'+selected);detail=p;
    let publicProduct=null;try{publicProduct=await loadProduct(selected);}catch(error){if(error.status!==404)throw error;}
    markup=view.productDetail(p,metadata,metadata.variants.filter(v=>v.codProducto===selected),publicProduct);
   }else if(module==='home')markup=view.home(user,workspace,await api.summary());
   else if(module==='pedidos'){const r=await api.orders(listQuery());rows=r.data;markup=view.orderList(r,filters);}
   else if(module==='inventario'){const r=await api.variants(listQuery());rows=r.data;markup=view.inventoryList(r,filters);}
   else if(module==='compras'){const [r,restocks]=await Promise.all([api.purchases({page,limit:20}),api.restocks()]);rows=r.data;markup=view.purchaseList(r,admin,restocks,metadata);}
   else if(module==='posventa'){const r=await api.returns({page,limit:20});rows=r.data;markup=view.returnsList(r,metadata,admin);}
   else if(module==='productos'){const r=await api.products({page,limit:20,q:filters.q,active:filters.active||'all'});rows=r.data;markup=view.productsList(r,metadata,filters);}
   else if(module==='equipo'){const [r,roles,assignments]=await Promise.all([api.users(listQuery()),users.loadRoles(),users.loadAssignments()]);rows=r.data;markup=view.teamModule(usersView(r,roles,assignments),r.pagination,filters);}
   else if(module==='catalogos')markup=view.catalogs(metadata);
   else if(module==='promociones'){const r=await business.table('promociones',page);rows=r.data;markup=view.promotions(metadata,r.data)+view.pages(r.pagination);}
   else if(module==='solicitudes'){
    const r=await business.requests(page);rows=r.data;markup=view.requestModule(r,hasPermission(user,'orders'));
   }else if(module==='facturas'){const r=await loadInvoices(page);rows=r.data;markup=view.invoiceModule(invoiceList(r));}
   else if(module==='reportes')markup=view.toolbar('Reportes','Datos históricos de la tienda. Actualiza para consultar los últimos movimientos.',view.refreshButton())+reportView(await business.reports());
   else if(module==='auditoria'){const r=await api.audit({page,limit:25});rows=r.data;markup=view.toolbar('Historial de operaciones','Registro de responsables y acciones. Los detalles privados permanecen fuera de este listado.')+dataTable(r.data,'Auditoría')+view.pages(r.pagination);}
   else {markup=view.toolbar('Consulta de tablas','Herramienta de supervisión con campos limitados y acceso de solo lectura.')+forms('tablas',metadata,admin);}
   if(current!==revision)return;
   setHtml(markup);dirty=false;
   for(const f of root.querySelectorAll('[data-ux-op]')){
    const pending=pendingOperation(f.dataset.uxOp,user.id);if(!pending)continue;
    if(pending.values.id&&f.elements.id&&String(f.elements.id.value)!==String(pending.values.id))continue;
    for(const [name,value]of Object.entries(pending.values)){const field=f.elements.namedItem(name);if(field&&field.type!=='file')field.value=value;}
    if(f.dataset.uxOp==='purchase'&&pending.lines?.length){const target=f.querySelector('#ux-purchase-lines');while(target.querySelectorAll('[data-purchase-line]').length<pending.lines.length)target.insertAdjacentHTML('beforeend',view.purchaseLine(metadata));[...target.querySelectorAll('[data-purchase-line]')].forEach((line,index)=>{for(const[name,value]of Object.entries(pending.lines[index]||{})){const input=line.querySelector(`[name="${name}"]`);if(input)input.value=value;}});}
    const result=f.querySelector('.ux-result');if(result)result.textContent='Recuperamos una operación sin respuesta confirmada. Reintenta con estos mismos datos para consultar su resultado sin duplicarla.';
   }
   const params=new URLSearchParams({modulo:module});if(selected)params.set('id',selected);for(const[k,v]of Object.entries(filters))if(v)params.set(k,v);if(module!=='home')history.replaceState(null,'','negocio.html?'+params);
  }catch(error){root.setAttribute('aria-busy','false');if(error.status===401)location.replace(loginUrl('panel.html'));else notify(error.message,true);}
 };
 const open=async(kind,id)=>{if(dirty&&!window.confirm('Tienes cambios sin guardar. ¿Salir de este formulario?'))return;selectedKind=kind;selected=Number(id);kardexPage=1;await load();root.querySelector('h1')?.scrollIntoView({block:'start'});};
 root.addEventListener('input',event=>{if(event.target.closest('[data-ux-op],[data-operation],#staff-create,#role-assign'))dirty=true;
  const f=event.target.form;
  if(f?.dataset.uxOp==='adjust'){const balance=Number(f.querySelector('[data-lot-balance]').dataset.lotBalance),qty=Number(f.elements.quantity.value);f.querySelector('[data-adjust-preview]').textContent='Saldo resultante: '+(balance+(f.elements.direction.value==='ENTRADA'?qty:-qty));}
  if(f&&['product-create','product-update'].includes(f.dataset.uxOp)){const box=f.querySelector('[data-price-preview]');if(box&&Number.isFinite(Number(f.elements.price.value)))box.textContent='Precio público estimado: '+new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD'}).format(Math.round(Number(f.elements.price.value)*100*(1+Number(metadata.taxRate??0.15)))/100)+' · IVA incluido';}
 });
 root.addEventListener('click',async event=>{
  const b=event.target.closest('button');if(!b||b.disabled)return;
  try{
   if(b.dataset.openOrder){module='pedidos';await open('order',b.dataset.openOrder);}
   else if(b.dataset.openVariant)await open('variant',b.dataset.openVariant);
   else if(b.dataset.openPurchase)await open('purchase',b.dataset.openPurchase);
   else if(b.dataset.openProduct)await open('product',b.dataset.openProduct);
   else if(b.hasAttribute('data-ux-back')){if(dirty&&!window.confirm('¿Descartar cambios sin guardar?'))return;selected=null;selectedKind='';await load();}
   else if(b.dataset.uxPage||b.dataset.page||b.dataset.invoicePage){page=Number(b.dataset.uxPage||b.dataset.page||b.dataset.invoicePage);await load();}
   else if(b.dataset.kardexPage){kardexPage=Number(b.dataset.kardexPage);await load();}
   else if(b.hasAttribute('data-ux-refresh'))await load();
   else if(b.hasAttribute('data-ux-reset')){filters={};page=1;await load();}
   else if(b.dataset.adjustLot){root.querySelector('#ux-adjustment').innerHTML=view.adjustment(Number(b.dataset.adjustLot),Number(b.dataset.balance),metadata);root.querySelector('#ux-adjustment').scrollIntoView({behavior:'smooth'});}
   else if(b.hasAttribute('data-add-purchase-line'))root.querySelector('#ux-purchase-lines').insertAdjacentHTML('beforeend',view.purchaseLine(metadata));
   else if(b.hasAttribute('data-remove-purchase-line')){if(root.querySelectorAll('[data-purchase-line]').length>1)b.closest('[data-purchase-line]').remove();}
   else if(b.hasAttribute('data-print-packing'))printDocument(view.packing(detail));
   else if(b.hasAttribute('data-print-kardex'))printDocument(printTable('Kardex de '+detail.variant.sku,new Date().toLocaleString('es-EC'),rows));
   else if(b.hasAttribute('data-print-table'))printDocument(printTable('Consulta de '+(root.querySelector('[name="resource"]')?.value||module),new Date().toLocaleString('es-EC'),rows));
   else if(b.hasAttribute('data-export-kardex')||b.hasAttribute('data-export')){
    const blob=new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='urban-'+module+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   }else if(b.dataset.editPromo){const p=rows.find(x=>x.codPromocion===Number(b.dataset.editPromo)),f=root.querySelector('[data-operation="promotion"]');f.closest('details').open=true;const values={id:p.codPromocion,name:p.nombre,code:p.codigo||'',type:p.tipoDescuento,value:Number(p.valorDescuento),start:String(p.fechaInicio).slice(0,10),end:String(p.fechaFin).slice(0,10),minimum:Number(p.compraMinima),maxUses:p.maxUsos??'',maxUsesPerCustomer:p.maxUsosCliente??'',active:String(p.activa)};for(const [key,value]of Object.entries(values))f.elements[key].value=value;f.scrollIntoView({behavior:'smooth'});
   }else if(b.dataset.requestId){const row=rows.find(x=>x.codMensaje===Number(b.dataset.requestId)),f=root.querySelector('[data-ux-op="respond-request"]');f.elements.id.value=row.codMensaje;if(dirty && f.elements.response.value && !window.confirm('Hay una respuesta sin enviar. ¿Descartarla para atender esta consulta?'))return;f.elements.response.value='';f.elements.status.value=row.status==='RESUELTA'?'RESUELTA':'EN_REVISION';f.elements.response.placeholder='Escribe una nueva respuesta para esta consulta';f.elements.response.focus();}
   else if(b.dataset.openInvoice){const r=await business.invoice(Number(b.dataset.openInvoice));root.querySelector('#ux-invoice-preview').innerHTML=view.invoiceView(r)+view.printInvoiceButton();detail={invoice:r};root.querySelector('#ux-invoice-preview').scrollIntoView({behavior:'smooth'});}
   else if(b.hasAttribute('data-ux-print-invoice')){printDocument(view.invoiceView(detail.invoice));}
   else if(b.dataset.userId){if(!window.confirm('¿Cambiar el acceso de esta cuenta? Sus sesiones anteriores dejarán de ser válidas.'))return;await users.changeActive(Number(b.dataset.userId),b.dataset.active==='true');await load();notify('Acceso actualizado.');}
   else if(b.dataset.removeUser){if(!window.confirm('¿Retirar esta función de la cuenta?'))return;await users.removeAssignment(Number(b.dataset.removeUser),Number(b.dataset.removeRole));await load();notify('Función retirada.');}
  }catch(error){notify(error.message,true);}
 });
 root.addEventListener('change',event=>{
  if(event.target.matches('[data-supplier-select]')){const row=metadata.suppliers.find(x=>x.codProveedor===Number(event.target.value)),f=event.target.form;for(const[name,key]of Object.entries({name:'nombre',phone:'telefono',email:'correo',address:'direccion'}))f.elements[name].value=row?.[key]||'';}
 });
 root.addEventListener('submit',async event=>{
  event.preventDefault();const f=event.target;
  if(f.hasAttribute('data-ux-filter')){filters=Object.fromEntries(new FormData(f));page=1;await load();return;}
  if(f.id==='table-filter'){const name=new FormData(f).get('resource');try{const r=await business.table(name,page);rows=r.data;root.querySelector('#business-results').innerHTML=dataTable(rows,name)+view.pages(r.pagination);}catch(e){notify(e.message,true);}return;}
  if(!f.reportValidity()||f.dataset.busy)return;
  if(session()?.user.id!==user.id){notify('La cuenta cambió. Recarga antes de registrar operaciones.',true);return;}
  const values=Object.fromEntries(new FormData(f)),op=f.dataset.uxOp||f.dataset.operation||f.id,id=Number(values.id),button=f.querySelector('[type="submit"]');
  f.dataset.busy='true';button.disabled=true;let pending=null;
  const box=f.querySelector('.ux-result,.form-result');
  if(box)box.textContent='Guardando…';
  try{
   const lines=[...f.querySelectorAll('[data-purchase-line],[data-receive-line],[data-return-line]')].map(row=>Object.fromEntries([...row.querySelectorAll('input,select')].map(x=>[x.name,x.value])));
   pending=beginOperation(op,values,lines);const operationKey=pending?.key;let result;
   if(op==='confirm')result=await business.confirm(id,{operationKey,accountId:Number(values.accountId),methodId:Number(values.methodId),reference:values.reference});
   else if(op==='delivery')result=await business.send(`/pedidos/${id}/entrega`,{status:values.status,...(values.carrier?{carrier:values.carrier,tracking:values.tracking}:{})},'put');
   else if(op==='issue-invoice'){result=await business.send(`/pedidos/${id}/factura`,{identification:values.identification});}
   else if(op==='stock-minimum')result=await business.setMinimum(id,Number(values.minimum));
   else if(op==='restock')result=await api.restock({operationKey,variantId:Number(values.variantId),quantity:Number(values.quantity),note:values.note});
   else if(op==='adjust')result=await business.send('/ajustes',{operationKey,lotId:Number(values.lotId),reasonId:Number(values.reasonId),quantity:Number(values.quantity),direction:values.direction,reason:values.reason});
   else if(op==='purchase'){const items=[...f.querySelectorAll('[data-purchase-line]')].map(l=>({variantId:Number(l.querySelector('[name="variantId"]').value),quantity:Number(l.querySelector('[name="quantity"]').value),cost:toCents(l.querySelector('[name="cost"]').value),taxRate:Number(l.querySelector('[name="taxRate"]').value)/100}));result=await business.send('/compras',{operationKey,supplierId:Number(values.supplierId),items,note:values.note});}
   else if(op==='receive'||op==='return'){
    const items=[...f.querySelectorAll(op==='receive'?'[data-receive-line]':'[data-return-line]')].map(l=>({variantId:Number(l.dataset.variant),quantity:Number(l.querySelector('[name^="quantity_"]').value),condition:l.querySelector('[name^="condition_"]').value})).filter(l=>l.quantity>0);
    if(!items.length)throw new Error('Indica al menos una cantidad mayor que cero.');
    result=await business.send(op==='receive'?`/compras/${id}/recepciones`:`/pedidos/${id}/devoluciones`,{operationKey,items,...(op==='receive'?{note:values.note}:{reason:values.reason})});
   }else if(op==='refund'||op==='reimburse-purchase')result=await business.send(op==='refund'?`/pedidos/${id}/reembolsos`:`/compras/${id}/reintegros`,{operationKey,returnId:Number(values.returnId),accountId:Number(values.accountId),amount:toCents(values.amount),reference:values.reference,reason:values.reason});
   else if(op==='pay-purchase')result=await business.send(`/compras/${id}/pago`,{operationKey,accountId:Number(values.accountId),methodId:Number(values.methodId),reference:values.reference});
   else if(op==='invoice-purchase')result=await business.send(`/compras/${id}/factura`,{document:values.document,date:values.date});
   else if(op==='return-purchase')result=await business.send(`/compras/${id}/devoluciones`,{operationKey,lotId:Number(values.lotId),quantity:Number(values.quantity),reason:values.reason});
   else if(op==='cancel-purchase'){if(!window.confirm('¿Cancelar esta compra?')){if(box)box.textContent='Cancelación descartada.';return;}result=await business.send(`/compras/${id}/cancelar`,{reason:values.reason});}
   else if(op==='product-create'||op==='product-update'){const body={name:values.name,description:values.description,price:toCents(values.price),categoryId:Number(values.categoryId),brandId:Number(values.brandId),...(op==='product-update'?{active:values.active==='true'}:{})};result=await transport[op==='product-create'?'post':'patch']('/gestion/productos'+(op==='product-update'?'/'+id:''),body);}
   else if(op==='product-image'){result=await uploadManagedProductImage(id,new FormData(f).get('image'),values.alt,values.principal==='on');}
   else if(op==='variant')result=await business.send('/variantes'+(id?'/'+id:''),{productId:Number(values.productId),sizeId:Number(values.sizeId),colorId:Number(values.colorId),sku:values.sku,minimum:Number(values.minimum),active:values.active==='true'},id?'put':'post');
   else if(op==='respond-request')result=await business.send(`/solicitudes/${id}/responder`,{status:values.status,response:values.response});
   else if(op==='supplier'){const body={...values};delete body.id;result=await business.send('/proveedores'+(id?'/'+id:''),body,id?'put':'post');}
   else if(op==='master')result=await business.send('/catalogos/'+values.kind,{name:values.name});
   else if(op==='account')result=await business.send('/cuentas',values);
   else if(op==='promotion')result=await business.savePromotion(id||null,{name:values.name,code:values.code,active:values.active==='true',type:values.type,value:toCents(values.value),start:values.start,end:values.end,minimum:toCents(values.minimum),maxUses:values.maxUses?Number(values.maxUses):null,maxUsesPerCustomer:values.maxUsesPerCustomer?Number(values.maxUsesPerCustomer):null});
   else if(op==='promotion-products')result=await transport.put('/gestion/experiencia/promociones/'+Number(values.promotionId)+'/productos',{productIds:new FormData(f).getAll('productIds').map(Number)});
   else if(op==='deactivate-promotion'){await business.deactivatePromotion(id);result={};}
   else if(op==='staff-create'){const body={...values,roles:new FormData(f).getAll('roles')};result=await users.createStaff(body);}
   else if(op==='role-assign')result=await users.addAssignment(Number(values.userId),Number(values.roleId));
   else throw new Error('Esta acción no está disponible.');
   finishOperation(pending);dirty=false;await options();await load();
   if(op==='issue-invoice'){root.querySelector('#ux-invoice-preview').innerHTML=view.invoiceView(result)+view.printInvoiceButton();detail.invoice=result;}
   notify(op==='receive'?'Recepción registrada. El inventario fue actualizado.':op==='confirm'?'Pago registrado. El pedido ya puede prepararse.':op==='restock'?'Solicitud de reposición enviada a administración.':'Cambios guardados correctamente.');
  }catch(error){finishOperation(pending,error);if(error.status===undefined)finishOperation(pending,{status:400});if(box){box.textContent=error.message+(error.detalles?.length?' '+error.detalles.map(x=>x.mensaje).join(' · '):'');box.tabIndex=-1;box.focus();}else notify(error.message,true);}
  finally{delete f.dataset.busy;button.disabled=false;}
 });
 window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
 document.addEventListener('click',event=>{const a=event.target.closest('a');if(a&&dirty&&!a.getAttribute('href')?.startsWith('#')){if(!window.confirm('Tienes cambios sin guardar. ¿Salir de esta pantalla?'))event.preventDefault();else dirty=false;}});
 await load();
}
