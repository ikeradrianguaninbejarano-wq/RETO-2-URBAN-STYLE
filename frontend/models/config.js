// URL HTTP pública; nunca incluir datos de conexión a PostgreSQL.
// Establecer la URL HTTPS definitiva de nuestra API al preparar la publicación.
export const API_URL_PRODUCCION = '';
export function apiBaseFor(host, productionUrl = API_URL_PRODUCCION) {
  if (['localhost', '127.0.0.1', '[::1]'].includes(host)) return 'http://localhost:5050/api/v1';
  if (!productionUrl) return '';
  const url = new URL(productionUrl);
  if (url.protocol !== 'https:' || ['localhost','127.0.0.1','[::1]'].includes(url.hostname) || url.username || url.password || url.search || url.hash) throw new Error('La API publicada debe usar una URL HTTPS pública sin credenciales.');
  return url.href.replace(/\/$/, '');
}
export const API_BASE_URL = apiBaseFor(globalThis.location?.hostname || 'localhost');
export const API_TIMEOUT_MS = 35000;
export const API_INITIAL_TIMEOUT_MS = 75000;
