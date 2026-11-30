import * as model from '../models/business.js';
import { shell,forms,dataTable,pagination,reportView,invoiceView,invoiceWithPrint,printTable,extraPurchaseForms,extraOrderForms,extraCatalogForms,promotionForms } from '../views/business.js';
import { toCents as cents, csv } from '../models/business-data.js';
export { csv } from '../models/business-data.js';
import { printDocument } from './print.js';
export { printDocument } from './print.js';
import { requireSession } from './auth.js';
import { hasPermission, session } from '../models/session.js';
import { pendingOperation, beginOperation, finishOperation } from '../models/operation-state.js';
import { fail,feedback } from './ui.js';
import { workspaceFor, allowedModule } from '../models/workspace.js';
import { loadInvoices } from '../models/invoices.js';
import { invoiceList } from '../views/invoices.js';
import { stockAlertView,minimumForm } from '../views/stock-alerts.js';
import { requestList, operationsHelp } from '../views/operations-help.js';
import { prepareBusinessFields } from './business-fields.js';
import { watchStockAlerts } from './stock-alerts.js';
const $=selector=>document.querySelector(selector);
function exportRows(rows,name){const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function showInvoice(result){
  $('#invoice-preview').innerHTML=invoiceWithPrint(result);
  const sheet = $('#invoice-preview .invoice-sheet'); sheet.setAttribute('tabindex', '-1'); sheet.focus();
  $('#print-invoice').onclick=()=>printDocument(invoiceView(result));
}
export async function business(){
  const user=await requireSession('negocio.html');if(!user)return;
  if(!hasPermission(user,'panel')){feedback('Esta cuenta no tiene acceso al personal.',true);return;}
  const admin=user.roles.includes('admin');let metadata=await model.options(),current='',page=1,rows=[],params={},resource='';
  $('#business-root').innerHTML=shell(user, workspaceFor(user));
  const content=$('#business-content');
  const show=async()=>{
    let result;
    if(current==='solicitudes'){result=await model.requests(page);rows=result.data;$('#business-results').innerHTML=requestList(result);return;}
    if(current==='inventario'){
      const [inventory,alerts]=await Promise.all([model.inventory({...params,page,limit:50}),model.stockAlerts()]);
      result=inventory;$('#inventory-alerts').innerHTML=stockAlertView(alerts);
    }
    else if(current==='compras')result=await model.purchases(page);
    else if(current==='pedidos'){
      result=await model.allOrders(page);
      rows=result.data.map(r=>({pedido:r.id,estado:r.status,entrega:r.deliveryStatus,pago:r.paymentStatus,totalUSD:(r.total/100).toFixed(2),fecha:r.created_at}));
    }else if(current==='tablas'&&resource)result=await model.table(resource,page);
    else if(current==='reportes'){$('#business-results').innerHTML=reportView(await model.reports());return;}
    else if(current==='catalogos'){$('#business-results').innerHTML=dataTable(metadata.suppliers,'Proveedores');return;}
    else if(current==='facturas'){result=await loadInvoices(page);rows=result.data;$('#business-results').innerHTML=invoiceList(result);return;}
    else if(current==='posventa'&&admin)result=await model.table('devoluciones',page);
    if(result){if(current!=='pedidos')rows=result.data;$('#business-results').innerHTML=dataTable(rows,current==='inventario'?`Inventario / ${params.view??'stock'}`:current)+pagination(result.pagination);}
  };
  const activate=async(tab)=>{
    if (!allowedModule(user, tab)) throw new Error('Este módulo no está disponible para tu rol.');
    current=tab;page=1;params={};rows=[];
    for(const link of document.querySelectorAll('[data-staff-module]')){if(link.dataset.staffModule===tab)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
    const title=workspaceFor(user).tasks.find(task=>task.id===tab)?.title||'Herramientas';
    document.querySelector('#staff-page-title').textContent=title;
    document.querySelector('.business-heading h1').textContent=title;
    content.innerHTML=operationsHelp(tab)+forms(tab,metadata,admin);content.setAttribute('aria-busy','true');
    if(tab==='compras')$('#business-results').insertAdjacentHTML('beforebegin',extraPurchaseForms(metadata,admin));
    if(tab==='inventario')$('#business-results').insertAdjacentHTML('beforebegin',minimumForm(metadata.variants));
    if(tab==='pedidos')$('#business-results').insertAdjacentHTML('beforebegin',extraOrderForms());
    if(tab==='catalogos')$('#business-results').insertAdjacentHTML('beforebegin',extraCatalogForms()+promotionForms());
    for (const form of content.querySelectorAll('[data-operation]')) {
      const pending = pendingOperation(form.dataset.operation, user.id);
      if (!pending) continue;
      const details = form.closest('details'); if (details) details.open = true;
      for (const field of form.querySelectorAll('[name]')) if (!field.closest('[data-line]') && Object.hasOwn(pending.values, field.name)) field.value = pending.values[field.name];
      const fieldset = form.querySelector('[data-lines]');
      if (fieldset) {
        const template = fieldset.querySelector('[data-line]');
        while (fieldset.querySelectorAll('[data-line]').length < pending.lines.length) fieldset.insertBefore(template.cloneNode(true), fieldset.querySelector('[data-add-line]'));
        [...fieldset.querySelectorAll('[data-line]')].forEach((line, index) => { for (const field of line.querySelectorAll('[name]')) if (pending.lines[index]?.[field.name] !== undefined) field.value = pending.lines[index][field.name]; });
      }
      form.querySelector('.form-result').textContent = 'Operación sin confirmar recuperada. Reintenta con los mismos datos para evitar duplicados.';
    }
    try{await show();await prepareBusinessFields(content,metadata,tab);}finally{content.setAttribute('aria-busy','false');}
  };
  $('#business-root').addEventListener('click',async event=>{
    const button=event.target.closest('button');if(!button)return;
    try{
      if(button.dataset.tab){await activate(button.dataset.tab);return;}
      if(button.hasAttribute('data-page')){page=Number(button.dataset.page);await show();}
      if(button.dataset.invoicePage){page=Number(button.dataset.invoicePage);await show();}
      if(button.dataset.requestId){const row=rows.find(row=>row.codMensaje===Number(button.dataset.requestId)),form=content.querySelector('[data-operation="respond-request"]');form.closest('details').open=true;form.elements.id.value=row.codMensaje;form.elements.response.value=row.response||'';form.elements.status.value=row.status==='RESUELTA'?'RESUELTA':'EN_REVISION';form.elements.response.focus();}
      if(button.dataset.openInvoice){button.disabled=true;try{showInvoice(await model.invoice(Number(button.dataset.openInvoice)));}finally{button.disabled=false;}}
      if(button.hasAttribute('data-export'))exportRows(rows,`urban-${current}`);
      if(button.hasAttribute('data-print-table'))printDocument(printTable(current,new Date().toLocaleString('es-EC'),rows));
      if(button.hasAttribute('data-refresh-report'))await show();
      if(button.hasAttribute('data-refresh-stock')){button.disabled=true;button.textContent='Actualizando…';try{await show();const box=$('#inventory-alerts');const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent='Alertas actualizadas a las '+new Date().toLocaleTimeString('es-EC')+'.';box.append(notice);}finally{if(button.isConnected){button.disabled=false;button.textContent='Actualizar alertas';}}}
      if(button.hasAttribute('data-add-line')){
        const fieldset=button.closest('[data-lines]'),copy=fieldset.querySelector('[data-line]').cloneNode(true);
        for(const input of copy.querySelectorAll('input'))input.value=input.name==='taxRate'?'15':'';
        fieldset.insertBefore(copy,button);
      }
      if(button.hasAttribute('data-remove-line')){const fieldset=button.closest('[data-lines]');if(fieldset.querySelectorAll('[data-line]').length>1)button.closest('[data-line]').remove();}
    }catch(error){const notice=document.createElement('p');notice.className='form-result';notice.setAttribute('role','alert');notice.setAttribute('tabindex','-1');notice.textContent=error.message;content.prepend(notice);notice.focus();}
  });
  content.addEventListener('submit',async event=>{
    event.preventDefault();const form=event.target;if(form.dataset.submitting==='true'||!form.reportValidity())return;
    if (session()?.user.id !== user.id) { fail(new Error('La cuenta cambió. Recarga antes de registrar operaciones.')); return; }
    const button=form.querySelector('[type="submit"],button:not([type])');button.disabled=true;form.dataset.submitting='true';
    let pending = null;
    try{
      const values=Object.fromEntries(new FormData(form));
      if(form.id==='inventory-filter'){params=Object.fromEntries(Object.entries(values).filter(([,v])=>v!==''));page=1;await show();return;}
      if(form.id==='table-filter'){resource=values.resource;page=1;await show();return;}
      let result;
      const operation=form.dataset.operation,id=Number(values.id);
      const data={...values};delete data.id;
      const lineValues = [...form.querySelectorAll('[data-line]')].map(line => Object.fromEntries([...line.querySelectorAll('input,select')].map(input => [input.name, input.value])));
      const items=[...form.querySelectorAll('[data-line]')].map(line=>{
        const read=name=>line.querySelector(`[name="${name}"]`)?.value;
        return {variantId:Number(read('variantId')),quantity:Number(read('quantity')),...(read('cost')!==undefined?{cost:cents(read('cost')),taxRate:Number(read('taxRate'))/100}:{}),...(read('condition')?{condition:read('condition')}:{})};
      });
      for (const field of ['amount', 'value', 'minimum']) if (Object.hasOwn(data, field)) cents(data[field]);
      pending = beginOperation(operation, values, lineValues);
      const operationKey = pending?.key;
      if(operation==='confirm')result=await model.confirm(id,{operationKey,accountId:Number(data.accountId),methodId:Number(data.methodId),reference:data.reference});
      if(operation==='order-detail'){result=await model.orderDetail(id);$('#order-detail').innerHTML=dataTable([result.sale],'Pedido y destinatario')+dataTable(result.items,'Prendas del pedido')+(result.delivery?dataTable([result.delivery],'Entrega'):'')+(result.paymentMethod?dataTable([{metodo:result.paymentMethod.name}],'Método elegido por el cliente'):'')+(result.payment?dataTable([result.payment],'Pago registrado'):'');}
      if(operation==='account')result=await model.send('/cuentas',data);
      if(operation==='stock-minimum')result=await model.setMinimum(id,Number(data.minimum));
      if(operation==='promotion')result=await model.savePromotion(id||null,{name:data.name,code:data.code,type:data.type,value:cents(data.value),start:data.start,end:data.end,minimum:cents(data.minimum),...(data.maxUses?{maxUses:Number(data.maxUses)}:{}),...(data.maxUsesPerCustomer?{maxUsesPerCustomer:Number(data.maxUsesPerCustomer)}:{})});
      if(operation==='deactivate-promotion'){await model.deactivatePromotion(id);result={};}
      if(operation==='respond-request')result=await model.send(`/solicitudes/${id}/responder`,{status:data.status,response:data.response});
      if(operation==='delivery')result=await model.send(`/pedidos/${id}/entrega`,{status:data.status,...(data.carrier?{carrier:data.carrier}:{}),...(data.tracking?{tracking:data.tracking}:{})},'put');
      if(operation==='issue-invoice'){result=await model.send(`/pedidos/${id}/factura`,{identification:data.identification});showInvoice(result);}
      if(operation==='open-invoice'){result=await model.invoice(id);showInvoice(result);}
      if(operation==='purchase')result=await model.send('/compras',{operationKey,supplierId:Number(data.supplierId),items,note:data.note});
      if(operation==='receive')result=await model.send(`/compras/${id}/recepciones`,{operationKey,items,note:data.note});
      if(operation==='purchase-detail'){result=await model.purchase(id);$('#purchase-detail').innerHTML=dataTable(result.items,'Detalle solicitado')+dataTable(result.received.map(r=>({variante:r.codVariante,recibidas:r._sum.cantidad})),'Cantidades recibidas');}
      if(operation==='cancel-purchase')result=await model.send(`/compras/${id}/cancelar`,{reason:data.reason});
      if(operation==='adjust')result=await model.send('/ajustes',{operationKey,lotId:Number(data.lotId),reasonId:Number(data.reasonId),quantity:Number(data.quantity),direction:data.direction,reason:data.reason});
      if(operation==='return')result=await model.send(`/pedidos/${id}/devoluciones`,{operationKey,items,reason:data.reason});
      if(operation==='refund')result=await model.send(`/pedidos/${id}/reembolsos`,{operationKey,returnId:Number(data.returnId),accountId:Number(data.accountId),amount:cents(data.amount),reason:data.reason,reference:data.reference});
      if(operation==='pay-purchase')result=await model.send(`/compras/${id}/pago`,{operationKey,accountId:Number(data.accountId),methodId:Number(data.methodId),reference:data.reference});
      if(operation==='invoice-purchase')result=await model.send(`/compras/${id}/factura`,{document:data.document,date:data.date});
      if(operation==='return-purchase')result=await model.send(`/compras/${id}/devoluciones`,{operationKey,lotId:Number(data.lotId),quantity:Number(data.quantity),reason:data.reason});
      if(operation==='reimburse-purchase')result=await model.send(`/compras/${id}/reintegros`,{operationKey,returnId:Number(data.returnId),accountId:Number(data.accountId),amount:cents(data.amount),reason:data.reason,reference:data.reference});
      if(operation==='supplier')result=await model.send('/proveedores'+(id?'/'+id:''),data,id?'put':'post');
      if(operation==='master')result=await model.send('/catalogos/'+data.kind,{name:data.name});
      if(operation==='variant')result=await model.send('/variantes'+(id?'/'+id:''),{productId:Number(data.productId),sizeId:Number(data.sizeId),colorId:Number(data.colorId),sku:data.sku,minimum:Number(data.minimum),active:data.active==='true'},id?'put':'post');
      if (result === undefined) throw new Error('La operación no tiene una respuesta válida. Revisa su estado antes de repetirla.');
      finishOperation(pending);
      if (session()?.user.id !== user.id) return;
      const reference=result?.numRecepcion??result?.numDevolucionVenta??result?.numDevolucionCompra??result?.numReembolso??result?.numReintegro??result?.numMovimiento??result?.numCompra??result?.id;
      const message='Operación completada'+(reference?` · Registro ${reference}`:'');
      form.querySelector('.form-result').textContent=message;feedback(message);
      if(['supplier','master','variant','account','stock-minimum'].includes(operation))metadata=await model.options();
      if(!['open-invoice','purchase-detail'].includes(operation))await show();
      if(operation==='delivery')await form.reloadOrder?.();
    }catch(error){finishOperation(pending,error);const message=error.message+(error.detalles?.length?' · '+error.detalles.map(d=>`${d.campo}: ${d.mensaje}`).join(' / '):'');const box=form.querySelector('.form-result');if(box){box.textContent=message;box.setAttribute('tabindex','-1');box.focus();}else fail(error);}
    finally{button.disabled=form.dataset.operation==='delivery'&&Boolean(form.elements.status.disabled);delete form.dataset.submitting;}
  });
  const requested = new URLSearchParams(location.search).get('modulo');
  await activate(requested && allowedModule(user, requested) ? requested : workspaceFor(user).tasks[0].id);
  if(hasPermission(user,'inventory'))watchStockAlerts('#inventory-alerts');
}
