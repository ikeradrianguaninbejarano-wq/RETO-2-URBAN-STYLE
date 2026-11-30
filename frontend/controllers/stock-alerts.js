import { stockAlerts } from '../models/business.js';
import { stockAlertView } from '../views/stock-alerts.js';

// Refresh while staff work in the page; no notifications outside the inventory area.
export function watchStockAlerts(selector, compact = false, onError = () => {}) {
  let running = false;
  const refresh = async () => {
    const box = document.querySelector(selector);
    if (!box || document.hidden || running) return;
    running = true;
    try {
      const markup = stockAlertView(await stockAlerts(1, compact ? 4 : 10), compact);
      if (box.isConnected && box.innerHTML !== markup) box.innerHTML = markup;
    } catch (error) { onError(error); }
    finally { running = false; }
  };
  const timer = setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pagehide', () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); }, { once: true });
  refresh();
}
