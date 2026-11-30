import { session } from '../models/session.js';
import { logout } from '../models/auth.js';
import { logoutControl } from '../views/session.js';
export function initializeSessionControls() {
  if (session() && !document.body.classList.contains('staff-page')) for (const nav of document.querySelectorAll('.utilities, #mobile-menu')) nav.insertAdjacentHTML('beforeend', logoutControl());
  let busy = false;
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-session-logout]'); if (!button || busy) return;
    busy = true; button.disabled = true;
    try { await logout(); location.assign('login.html'); }
    catch { location.assign('login.html?logout=error'); }
  });
}
