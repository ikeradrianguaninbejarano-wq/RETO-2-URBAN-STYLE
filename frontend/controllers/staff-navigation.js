import { staffSidebar,staffTopbar } from '../views/staff-layout.js';
import { workspaceFor } from '../models/workspace.js';
export function staffNavigation(user) {
  const workspace=workspaceFor(user),page={name:document.body.dataset.page,search:location.search};
  document.body.classList.add('staff-page');
  document.querySelector('header').innerHTML=staffTopbar(user,workspace);
  document.querySelector('footer')?.remove();
  document.querySelectorAll('.crumb').forEach(el=>el.remove());
  document.body.insertAdjacentHTML('beforeend',staffSidebar(user,workspace,page));
  const toggle=document.querySelector('.staff-menu-toggle'),sidebar=document.querySelector('.staff-sidebar');
  const mobile=matchMedia('(max-width: 900px)');
  const close=()=>{toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Abrir menú de trabajo');document.body.classList.remove('staff-menu-open');if(mobile.matches){sidebar.inert=true;}else sidebar.inert=false;};
  toggle.addEventListener('click',()=>{
    const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Cerrar menú de trabajo':'Abrir menú de trabajo');document.body.classList.toggle('staff-menu-open',open);sidebar.inert=mobile.matches&&!open;if(open)sidebar.querySelector('a').focus();
  });
  document.querySelector('.staff-menu-close').addEventListener('click',()=>{close();toggle.focus();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){close();toggle.focus();}});
  document.addEventListener('click',event=>{if(mobile.matches&&toggle.getAttribute('aria-expanded')==='true'&&!sidebar.contains(event.target)&&!toggle.contains(event.target))close();});
  mobile.addEventListener('change',close);close();
  if(page.name==='cuenta.html')document.querySelector('#staff-page-title').textContent='Mi perfil';
}
