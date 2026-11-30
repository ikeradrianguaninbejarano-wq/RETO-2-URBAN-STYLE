import { $ } from './ui.js';
import { session, hasPermission } from '../models/session.js';
import { staffNavigation } from './staff-navigation.js';
export function navigation() {
  const staff=hasPermission(session()?.user,'panel');
  if(staff){staffNavigation(session().user);return;}
  for (const container of [$('.desktop-nav'), $('#mobile-menu')].filter(Boolean)) {
    const account = document.createElement('a'); account.href = session() ? 'cuenta.html' : 'login.html'; account.textContent = session() ? 'Mi cuenta' : 'Iniciar sesión'; account.className = session() ? 'account-link' : 'login-link'; if (container.matches('.desktop-nav') && !session()) document.querySelector('.utilities').prepend(account); else container.append(account);
  }
  const toggle = $("#menu-toggle"),
    menu = $("#mobile-menu");
  const close = () => {
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menú");
  };
  toggle.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      close();
      toggle.focus();
    }
  });
  matchMedia("(min-width:1101px)").addEventListener("change", (event) => {
    if (event.matches) close();
  });
  for (const detail of document.querySelectorAll("details[id]"))
    if (location.hash === `#${detail.id}`) detail.open = true;
  window.addEventListener("hashchange", () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.tagName === "DETAILS") target.open = true;
  });
}
