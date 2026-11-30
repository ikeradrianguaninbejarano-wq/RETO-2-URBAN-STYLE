import { saveMessage } from '../models/messages.js';
import { customerRequest } from '../models/experience.js';
import { session } from '../models/session.js';
import { connectValidation, showApiErrors } from './validation.js';
import { $, feedback, fail } from './ui.js';
export function contact() {
  const form = $('#contact');
  const customer=session()?.user;
  const identify=()=>{if(customer?.roles.includes('user')){form.elements.name.value=[customer.name,customer.lastName].filter(Boolean).join(' ');form.elements.email.value=customer.email;form.elements.email.readOnly=true;}};
  identify();
  const validate = connectValidation(form);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validate()) return;
    const button = form.querySelector('button');
    button.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(form));
      const result = customer?.roles.includes('user') ? await customerRequest({subject:data.subject,message:data.message.trim()}) : await saveMessage({ name: data.name.trim(), email: data.email.trim(), subject: data.subject, message: data.message.trim(), consent: true });
      form.reset();
      identify();
      feedback(`Consulta recibida por la tienda, referencia ${String(result.id).slice(0, 8)}. No se ha enviado un correo.`);
      $('#feedback').focus();
    } catch (error) { showApiErrors(form, error); fail(error); }
    finally { button.disabled = false; }
  });
}
