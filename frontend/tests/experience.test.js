import test from 'node:test';
import assert from 'node:assert/strict';
import { ordersList, progress, requestForm, transfer, requestsList } from '../views/customer.js';
test('Las consultas muestran ambas respuestas en orden y destacan la última sin inyectar HTML',()=>{
 const html=requestsList({data:[{codMensaje:1,motivo:'Tallas',status:'RESUELTA',fechaEnvio:'2026-11-29T12:00:00Z',mensaje:'Consulta de talla',responseHistory:[{response:'Revisamos la disponibilidad',status:'EN_REVISION',date:'2026-11-29T13:00:00Z'},{response:'Agotada <script>alert(1)</script>',status:'RESUELTA',date:'2026-11-29T14:00:00Z'}]}],pagination:{page:1,total:1,totalPages:1}});
 assert.ok(html.indexOf('Revisamos la disponibilidad')<html.indexOf('Agotada'));
 assert.match(html,/Última respuesta de Urban Style/);assert.doesNotMatch(html,/<script>/);assert.match(html,/data-refresh-requests/);
});
import { orderDetail, inventoryList, productsList, requestModule } from '../views/desk.js';
import { workspaceFor } from '../models/workspace.js';
test('La cuenta muestra estados de pago y entrega y escapa datos del comprador',()=>{
 const html=ordersList({data:[{id:1,total:4025,status:'CONFIRMADA',paymentStatus:'PAGADO',deliveryStatus:'ENVIADA',created_at:'2026-11-28T12:00:00Z',token:'a'.repeat(48),items:[{name:'<script>alert(1)</script>',size:'M',color:'Negro',quantity:1}]}],pagination:{page:1,total:1,totalPages:1}});
 assert.match(html,/Pagado/);assert.match(html,/Enviado/);assert.doesNotMatch(html,/<script>/);
});
test('Seguimiento identifica etapa actual y guía sin enlaces inventados de transportista',()=>{
 const html=progress({status:'CONFIRMADA',deliveryStatus:'ENVIADA',delivery:{tracking:'GUIA-123',carrier:'Pruebas'}});
 assert.match(html,/aria-current="step"/);assert.match(html,/GUIA-123/);assert.doesNotMatch(html,/href="https/);
});
test('Transferencias muestran la cuenta comercial autorizada y permiten configuración del servidor',()=>{
 const order={id:2,total:5000,status:'PENDIENTE',paymentMethod:{name:'TRANSFERENCIA'}};
 assert.match(transfer(order,{}),/Banco Pichincha/);
 assert.match(transfer(order,{}),/2214730590/);
 assert.match(transfer(order,{transfer:{bank:'Banco QA',holder:'Urban',account:'123456',type:'Ahorros'}}),/123456/);
});
test('Inventario no ofrece abrir datos de pedidos desde consultas sobre tallas',()=>{
 const result={data:[{codMensaje:1,motivo:'Tallas',nombre:'Cliente',fechaEnvio:'2026-11-28',mensaje:'Consulta',status:'RECIBIDA',orderId:25}],pagination:{page:1,totalPages:1,total:1}};
 assert.doesNotMatch(requestModule(result,false),/data-open-order/);
 assert.match(requestModule(result,true),/data-open-order="25"/);
});
test('Los módulos administrativos están disponibles solo para administrador',()=>{
 assert.ok(workspaceFor({roles:['admin']}).tasks.some(t=>t.id==='productos'));
 for(const role of ['inventario','gestor_pedidos'])for(const id of ['productos','equipo','auditoria','promociones'])assert.ok(!workspaceFor({roles:[role]}).tasks.some(t=>t.id===id));
});
