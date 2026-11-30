import test from 'node:test';
import assert from 'node:assert/strict';
import {readCart,writeCart,writeCoupon,readCoupon} from '../models/storage.js';
import {rememberCheckout,resumeCheckout} from '../models/checkout-continuation.js';
import {login,register,logout} from '../models/auth.js';
const selected=[{id:2,size:'M',color:'Negro',quantity:1}];
function isolated(t){
 const previous={local:globalThis.localStorage,session:globalThis.sessionStorage,fetch:globalThis.fetch};
 const memory=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};};
 globalThis.localStorage=memory();globalThis.sessionStorage=memory();
 t.after(()=>{globalThis.localStorage=previous.local;globalThis.sessionStorage=previous.session;globalThis.fetch=previous.fetch;});
}
const signedIn={token:'test-only-token',expiresIn:1800,usuario:{id:1,roles:['user'],name:'Cliente',email:'cliente@example.test'}};
test('El login recupera la selección de invitado si la bolsa se pierde durante la autenticación',async t=>{
 isolated(t);writeCart(selected);writeCoupon('PROMO');
 globalThis.fetch=async()=>{writeCart([]);return new Response(JSON.stringify(signedIn));};
 await login({email:'cliente@example.test',password:'SoloPruebas123'});
 assert.deepEqual(readCart(),selected);assert.equal(readCoupon(),'PROMO');assert.equal(resumeCheckout(),false);
});
test('Registro seguido de login conserva la compra y el cierre explícito no la resucita',async t=>{
 isolated(t);writeCart(selected);
 globalThis.fetch=async(url)=>new Response(JSON.stringify(url.endsWith('/auth/register')?{usuario:{id:1}}:signedIn));
 await register({email:'cliente@example.test',password:'SoloPruebas123'});writeCart([]);
 await login({email:'cliente@example.test',password:'SoloPruebas123'});assert.deepEqual(readCart(),selected);
 await logout();await login({email:'cliente@example.test',password:'SoloPruebas123'});assert.deepEqual(readCart(),[]);
});
test('Retomar la compra respeta una bolsa modificada durante el acceso y nunca restaura sin intención previa',t=>{
 isolated(t);assert.equal(resumeCheckout(),false);assert.deepEqual(readCart(),[]);
 writeCart(selected);rememberCheckout();const changed=[{...selected[0],quantity:2}];writeCart(changed);resumeCheckout();assert.deepEqual(readCart(),changed);
});
