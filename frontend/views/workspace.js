import { escape as e } from './format.js';
import { workspaceIcon } from './staff-layout.js';
export function workspaceHome(user, workspace) {
  const cards=workspace.admin?workspace.tasks.filter(task=>['reportes','pedidos','facturas','inventario','compras','solicitudes'].includes(task.id)):workspace.tasks;
  return `<div class="workspace" data-workspace="${workspace.admin ? 'admin' : user.roles.includes('gestor_pedidos') ? 'orders' : 'inventory'}">

    <div class="workspace-main"><div class="workspace-welcome"><p class="eyebrow">${e(workspace.role)} / URBAN STYLE</p><h1>${e(workspace.heading)}</h1><p>Hola, ${e(user.name)}. ${e(workspace.description)}</p></div>
    ${workspace.tasks.some(task=>task.id==='inventario')?'<div id="workspace-stock-alerts" aria-live="polite"></div>':''}<section aria-labelledby="workspace-tasks"><div class="workspace-section-heading"><h2 id="workspace-tasks">Tu trabajo de hoy</h2><span>Herramientas de ${e(workspace.role.toLowerCase())}</span></div><div class="workspace-cards">${cards.map((task, index) => `<a class="workspace-card" href="${e(task.href)}"><span class="workspace-card-icon">${workspaceIcon(task.id)}</span><h3>${e(task.title)}</h3><p>${e(task.description)}</p><span class="workspace-card-open">Abrir módulo →</span></a>`).join('')}</div></section>
    ${workspace.admin ? '<details class="workspace-admin" id="workspace-catalog"><summary>Administrar productos y equipo</summary><section id="product-management" aria-label="Gestión de productos"></section><section id="user-management" aria-label="Usuarios y roles"></section></details>' : ''}</div></div>`;
}
export function accountWelcome(user, staff) {
  if(staff)return `<div class="account-welcome"><p class="eyebrow">PERFIL DEL PERSONAL</p><h1>Hola, ${e(user.name)}.</h1><p>${e(user.email)}</p><p>Funciones: ${e(user.roles.join(', '))}</p><a class="button" href="panel.html">MI ESPACIO DE TRABAJO ↗</a></div>`;
  return `<div class="account-welcome"><p class="eyebrow">${staff ? 'PERFIL DEL PERSONAL' : 'MI ESPACIO / URBAN STYLE'}</p><h1>Hola, ${e(user.name)}.</h1><p>${staff ? 'Tu cuenta y tus compras personales, en un solo lugar.' : 'Tus pedidos, comprobantes y consultas. Todo a mano.'}</p><p class="account-email">${e(user.email)}</p><div class="account-shortcuts">${staff ? '<a class="button" href="panel.html">MI ESPACIO DE TRABAJO ↗</a>' : '<a class="button" href="catalogo.html">EXPLORAR PRENDAS ↗</a>'}<a href="#my-orders">Mis pedidos</a><a href="#my-invoices-section">Mis facturas</a><a href="#my-requests">Mis solicitudes</a><button type="button" id="sign-out" class="text-button">Cerrar sesión</button></div></div><section class="account-section"><h2>Mis pedidos</h2><div id="my-orders" aria-live="polite"></div></section>`;
}
