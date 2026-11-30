import { api } from './api.js';
export const saveMessage = ({ name, email, subject, message, consent }) =>
  api.post('/contacto', { name, email, subject, message, consent });
