import test from 'node:test';
import assert from 'node:assert/strict';
import { readCart, writeCart, CART_KEY, CART_PERSIST_KEY } from '../models/storage.js';
import { selectedVariant, colorsFor, availability } from '../models/variant-selection.js';
import { variantSelector } from '../views/variant-selection.js';
import {favorites,toggleFavorite,clearFavorites} from '../models/preferences.js';
import {paymentDetails,validateCardFields,assertCardSession} from '../models/cards.js';
const product={id:1,name:'Prenda',variants:[{size:'S',color:'Negro',stock:2},{size:'M',color:'Gris',stock:0}]};
test('Una visita nueva ignora la bolsa persistida y conserva únicamente selecciones de la sesión',t=>{
 const oldLocal=globalThis.localStorage,oldSession=globalThis.sessionStorage,local=new Map([['urban-style-cart-v1',JSON.stringify([{id:1,size:'S',color:'Negro',quantity:1}])]]),current=new Map();
 const storage=map=>({getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)});
 globalThis.localStorage=storage(local);globalThis.sessionStorage=storage(current);
 t.after(()=>{globalThis.localStorage=oldLocal;globalThis.sessionStorage=oldSession;});
 assert.deepEqual(readCart(),[]);const rows=[{id:1,size:'S',color:'Negro',quantity:1}];writeCart(rows);assert.deepEqual(readCart(),rows);assert.ok(current.has(CART_KEY));assert.ok(local.has(CART_PERSIST_KEY));current.delete(CART_KEY);assert.deepEqual(readCart(),rows);writeCart([]);assert.deepEqual(readCart(),[]);writeCart(rows);current.clear();assert.deepEqual(readCart(),[]);
});
test('No se elige una variante por omisión y los colores pertenecen a la talla elegida',()=>{
 assert.equal(selectedVariant(product,''),undefined);assert.equal(selectedVariant(product,'0'),product.variants[0]);assert.equal(selectedVariant(product,'-1'),undefined);
 assert.deepEqual(colorsFor(product,'S').map(v=>v.color),['Negro']);assert.match(availability(product.variants[1]),/sin stock/);
 const html=variantSelector(product,'test');assert.match(html,/data-color-field hidden/);assert.match(html,/data-variant-color required disabled/);
});
test('Los favoritos antiguos se ignoran y cada cuenta tiene sus favoritos de sesión',t=>{
 const previous=globalThis.sessionStorage,values=new Map();
 globalThis.sessionStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
 t.after(()=>{globalThis.sessionStorage=previous;});
 const user=id=>values.set('urban-auth',JSON.stringify({token:'test',user:{id,roles:['user']},expiresAt:Date.now()+60000}));
 user(1);assert.deepEqual(favorites(),[]);toggleFavorite(2);assert.deepEqual(favorites(),[2]);user(2);assert.deepEqual(favorites(),[]);user(1);clearFavorites();assert.deepEqual(favorites(),[]);
});
test('El pago exige tarjeta elegida y CVV, o referencia y confirmación de transferencia',()=>{
 assert.throws(()=>paymentDetails({elements:{}},'TARJETA'),/selecciona/);
 assert.throws(()=>paymentDetails({elements:{cardId:{value:'2'}}},'TARJETA'),/seguridad/);
 assert.deepEqual(paymentDetails({elements:{cardId:{value:'2'},cardSecurityCode:{value:'123'}}},'TARJETA'),{cardId:2,securityCode:'123'});
 assert.throws(()=>paymentDetails({elements:{transferReference:{value:'TRX-123456'}}},'TRANSFERENCIA'),/confirma/);
 assert.deepEqual(paymentDetails({elements:{transferReference:{value:'TRX-123456'},transferAcknowledged:{checked:true}}},'TRANSFERENCIA'),{transferReference:'TRX-123456'});
});
test('La tarjeta exige formato numérico y permite años anteriores',()=>{
 const fields={number:'1234567890098765',holder:'Cliente Prueba',month:12,year:2028,securityCode:'123'},now=new Date('2026-11-29');
 assert.doesNotThrow(()=>validateCardFields(fields,now));
 assert.throws(()=>validateCardFields({...fields,securityCode:''}),/seguridad/);
 assert.doesNotThrow(()=>validateCardFields({...fields,year:2005},now));
 assert.throws(()=>validateCardFields({...fields,holder:'Ramirez@123'}),/titular/);
 assert.throws(()=>validateCardFields({...fields,year:'005'}),/año/);
 assert.throws(()=>paymentDetails({elements:{cardId:{value:'2'},cardSecurityCode:{value:'1234'}}},'TARJETA'),/tres/);
 assert.throws(()=>validateCardFields({...fields,month:13},now),/mes/);
});
test('Una sesión vencida no se confunde con un cambio de usuario',t=>{
 const previous=globalThis.sessionStorage,values=new Map();
 globalThis.sessionStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
 t.after(()=>{globalThis.sessionStorage=previous;});
 assert.throws(()=>assertCardSession(1),error=>error.status===401&&/sesión venció/.test(error.message));
 values.set('urban-auth',JSON.stringify({token:'test',user:{id:2,roles:['user']},expiresAt:Date.now()+60000}));
 assert.throws(()=>assertCardSession(1),error=>error.status===409&&/otra cuenta/.test(error.message));
 assert.doesNotThrow(()=>assertCardSession(2));
});
