// Unicode names accept letters with accents, compound surnames and apostrophes.
export const patterns = {
  name: /^(?=.{3,80}$)\p{L}[\p{L}\p{M}]*(?:[ '\u2019-][\p{L}\p{M}]+)*$/u,
  email:
    /^(?=.{3,120}$)[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/,
  address:
    /^(?=[\s\S]{10,300}$)(?=[\s\S]*[\p{L}\p{N}])[\p{L}\p{M}\p{N}\s.,#º°/'’()-]+$/u,
  phone: /^[+0-9 ()-]{7,30}$/,
  message: /^(?=[\s\S]{10,1000}$)(?=[\s\S]*[\p{L}\p{N}])[\s\S]+$/u,
};
export function validateField(name, value, checked = false) {
  const text = String(value ?? '').trim();
  const errors = {
    name: 'Escribe un nombre de 3 a 80 caracteres, con letras, espacios, guiones o apóstrofes.',
    email:
      'Escribe un correo válido, por ejemplo nombre@correo.com, de hasta 120 caracteres.',
    address: 'Escribe una dirección y ciudad de 10 a 300 caracteres.',
    phone: 'Escribe un teléfono de 7 a 30 caracteres.',
    deliveryMode: 'Selecciona envío o retiro.',
    subject: 'Selecciona el motivo de tu consulta.',
    message:
      'Escribe un mensaje de 10 a 1000 caracteres que incluya letras o números.',
    consent: 'Marca la casilla para confirmar antes de continuar.',
  };
  let valid = true;
  if (name in patterns) valid = patterns[name].test(text);
  if (name === 'deliveryMode') valid = ['ENVIO', 'RETIRO'].includes(text);
  if (name === 'subject')
    valid = [
      'Tallas',
      'Mi pedido',
      'Devoluciones',
      'Consulta general',
    ].includes(text);
  if (name === 'consent') valid = checked;
  return valid ? '' : errors[name];
}
