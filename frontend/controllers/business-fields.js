import * as model from '../models/business.js';

export async function prepareBusinessFields(content,metadata,module) {
  for(const select of content.querySelectorAll('[data-supplier-select]'))select.addEventListener('change',()=>{
    const row=metadata.suppliers.find(row=>row.codProveedor===Number(select.value)),form=select.form;
    for(const [name,key] of Object.entries({name:'nombre',phone:'telefono',email:'correo',address:'direccion'}))form.elements[name].value=row?.[key]||'';
  });
  if(!['pedidos','facturas','posventa'].includes(module))return;
  const orderInputs=[...content.querySelectorAll('[data-operation="delivery"] [name="id"],[data-operation="issue-invoice"] [name="id"]')];
  for(const input of orderInputs)input.disabled=true;
  const orders=await model.allOrders(1);
  const list=document.createElement('datalist');list.id='available-orders';
  for(const order of orders.data){const option=document.createElement('option');option.value=order.id;option.label=`Pedido ${order.id} · ${order.status} · ${order.deliveryStatus}`;list.append(option);}
  content.append(list);
  for(const form of content.querySelectorAll('[data-operation]')){
    if(!['delivery','issue-invoice','order-detail','confirm','return'].includes(form.dataset.operation))continue;
    const input=form.elements.id;input.setAttribute('list',list.id);
    const help=document.createElement('small');help.textContent='Selecciona un pedido de la lista o escribe su número.';input.after(help);
    if(!['delivery','issue-invoice'].includes(form.dataset.operation))continue;
    let revision=0;
    const load=async()=>{
      const current=++revision,result=form.querySelector('.form-result');result.textContent='Consultando pedido…';
      if(form.elements.identification)form.elements.identification.value='';
      if(form.elements.status){form.elements.status.disabled=true;form.elements.status.replaceChildren();}
      const button=form.querySelector('[type=submit]');button.disabled=true;
      try{
        if(!/^[1-9][0-9]*$/.test(input.value))throw new Error('Selecciona un número de pedido válido.');
        const order=await model.orderDetail(Number(input.value));if(current!==revision||!form.isConnected)return;
        if(form.elements.identification){form.elements.identification.value=order.buyer?.identificacion||'';result.textContent=order.buyer?.identificacion?'Identificación cargada del comprador.':'El comprador no tiene identificación guardada. Solicítala antes de emitir la factura.';button.disabled=false;}
        if(form.elements.status){
          const next={PENDIENTE:'PREPARADA',PREPARADA:'ENVIADA',ENVIADA:'ENTREGADA'}[order.delivery?.estadoEntrega];
          const confirmed=order.status;
          // The server is authoritative even for orders outside the current list.
          const status=form.elements.status;status.replaceChildren();
          if(next){const option=document.createElement('option');option.value=next;option.textContent=next[0]+next.slice(1).toLowerCase();status.append(option);status.disabled=false;button.disabled=false;}
          result.textContent='Entrega actual: '+(order.delivery?.estadoEntrega||'Sin datos')+(next?' · Siguiente: '+next:'. No quedan transiciones.');
          if(confirmed!=='CONFIRMADA'){button.disabled=true;status.disabled=true;result.textContent+=' Confirma el pago antes de preparar.';}
          for(const name of ['carrier','tracking']){form.elements[name].required=next==='ENVIADA';form.elements[name].disabled=next!=='ENVIADA';}
        }
      }catch(error){if(current===revision){result.textContent=error.message;button.disabled=true;}}
    };
    input.addEventListener('change',load);form.reloadOrder=load;
    if(form.elements.status) {form.elements.status.replaceChildren();form.elements.status.disabled=true;form.querySelector('[type=submit]').disabled=true;}
  }
  for(const input of orderInputs)input.disabled=false;
}
