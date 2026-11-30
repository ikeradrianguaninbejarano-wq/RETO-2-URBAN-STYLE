import test from 'node:test';
import assert from 'node:assert/strict';
import {requestList} from '../views/operations-help.js';
import {checkoutView} from '../views/checkout.js';
import {invoiceList} from '../views/invoices.js';
import {payDemo} from '../models/demo-payment.js';
import {storeAuth} from '../models/session.js';
test('Compra solo online y listados accesibles sin inyectar contenido de solicitudes',()=>{
  const html=checkoutView([{nombre:'TARJETA',codMetodoPago:3}]);
  assert.doesNotMatch(html,/RETIRO|EFECTIVO/);assert.match(html,/card-wallet-root/);assert.doesNotMatch(html,/<select name="demoInstrument"/);assert.match(html,/name="identification"/);
  const list=requestList({data:[{codMensaje:1,motivo:'Tallas',nombre:'<img onerror=x>',correo:'demo@example.test',mensaje:'<script>x</script>',fechaEnvio:'2026-11-27T12:00:00Z',status:'RECIBIDA',response:''}],pagination:{total:1,page:1,totalPages:1}});
  assert.doesNotMatch(list,/<script>|<img onerror/);assert.match(list,/data-request-id="1"/);
  const invoices=invoiceList({data:[{id:42,orderId:5,number:'ACAD-5',date:'2026-11-27',total:100,status:'EMITIDA'}],pagination:{page:1,total:1,totalPages:1}});
  assert.match(invoices,/ID interno de factura: <strong>42/);
});
test('Pago demo conserva la clave después de perder la respuesta y separa instrumentos',async t=>{
  const originalFetch=globalThis.fetch,originalStorage=globalThis.sessionStorage,map=new Map();
  globalThis.sessionStorage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};
  t.after(()=>{globalThis.fetch=originalFetch;globalThis.sessionStorage=originalStorage;});
  storeAuth({token:'test',expiresIn:600,usuario:{id:1,roles:['user'],name:'Prueba'}});
  const attempts=[];let fail=true;
  globalThis.fetch=async(_url,options)=>{attempts.push(JSON.parse(options.body));if(fail)throw Error('network');return new Response(JSON.stringify({demo:true,status:'APROBADO'}));};
  const code='a'.repeat(48);
  await assert.rejects(payDemo(code,'demo_approved'));
  await assert.rejects(payDemo(code,'demo_declined'),/misma tarjeta/);
  fail=false;assert.equal((await payDemo(code,'demo_approved')).status,'APROBADO');assert.equal(attempts[0].operationKey,attempts[1].operationKey);
});
