import { api } from './api';
// Configuración del simulador académico de pagos (sin dinero real).
export const demoSettings = () => api.get('/pagos/demo');
