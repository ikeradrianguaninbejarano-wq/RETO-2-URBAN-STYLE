import {loadCards,saveCard,removeCard,assertCardSession,validateCardFields} from '../models/cards.js';
import {cardWallet} from '../views/cards.js';
import {session} from '../models/session.js';
function showCardError(box,error){
 box.textContent=error.status===401?'Tu sesión venció. Inicia sesión de nuevo para continuar con tus tarjetas.':error.message;
 if(error.status===401){const link=document.createElement('a'),page=document.body.dataset.page;link.href='login.html?return='+encodeURIComponent(['checkout.html','cuenta.html','pedido.html'].includes(page)?page:'cuenta.html');link.textContent=' Iniciar sesión';box.append(link);}
}
export async function initializeCards(root,payment=true){
 if(!root)return;
 const owner=session()?.user.id;
 const render=async selected=>{assertCardSession(owner);const cards=await loadCards();assertCardSession(owner);root.innerHTML=cardWallet(cards,payment);root.setAttribute('aria-busy','false');if(selected)root.querySelector('[name="cardId"][value="'+selected+'"]')?.click();};
 root.addEventListener('change',event=>{
  if(event.target.name==='cardId'){
   const details=root.querySelector('.new-card');if(details)details.open=false;
   const security=root.querySelector('[name="cardSecurityCode"]');if(security)security.value='';
  }
 });
 root.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button||!root.contains(button))return;
  const box=root.querySelector('.card-wallet-status'),wallet=root.querySelector('[data-card-wallet]');
  if(!wallet)return;
  const input=name=>wallet.querySelector('[name="'+name+'"]');
  try{
   assertCardSession(owner);
   if(button.hasAttribute('data-save-card')){
    const values={number:input('cardNumber').value,holder:input('cardHolder').value,month:input('cardMonth').value,year:input('cardYear').value,securityCode:input('cardSecurityCode').value};
    if(!values.number||!values.holder||!values.month||!values.year)throw Error('Completa número, titular y vencimiento de la tarjeta.');
    validateCardFields(values);
    button.disabled=true;box.textContent='Guardando tarjeta…';const card=await saveCard(values);await render(card.id);if(payment)root.querySelector('[name="cardSecurityCode"]').value=values.securityCode;root.querySelector('.card-wallet-status').textContent='Tarjeta guardada en tu cuenta.';
   }
   if(button.dataset.removeCard){button.disabled=true;await removeCard(Number(button.dataset.removeCard));await render();root.querySelector('.card-wallet-status').textContent='Tarjeta eliminada.';}
  }catch(error){showCardError(box,error);button.disabled=false;}
 });
 try{await render();}catch(error){showCardError(root,error);root.setAttribute('aria-busy','false');}
}
