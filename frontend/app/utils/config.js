// Dirección de la API. Se define al construir con la variable API_URL (config/environment.js).
import ENV from 'frontend/config/environment';

export const API_BASE_URL = String(ENV.APP.API_URL || '').replace(/\/$/, '');
export const API_TIMEOUT_MS = 35000;
export const API_INITIAL_TIMEOUT_MS = 75000;
