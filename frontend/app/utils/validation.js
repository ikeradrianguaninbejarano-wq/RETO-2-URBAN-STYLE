// Reglas compartidas con el backend (server/validators/rules.js) y con los CHECK de la BD.
// Letras latinas con tildes y ñ; sin \p{L} para que las tres capas acepten lo mismo.
const LETTER = 'A-Za-zÀ-ÖØ-öø-ÿ';
const personName = new RegExp(
  `^(?=.{3,80}$)[${LETTER}]+(?:[ '’-][${LETTER}]+)*$`,
);

export const patterns = {
  name: personName,
  lastName: personName,
  company: new RegExp(`^(?=.{3,150}$)(?=.*[${LETTER}])[${LETTER}0-9 .,&'’-]+$`),
  email:
    /^(?=.{3,120}$)[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/,
  address:
    /^(?=[\s\S]{10,300}$)(?=[\s\S]*[\p{L}\p{N}])[\p{L}\p{M}\p{N}\s.,#º°/'’()-]+$/u,
  phone: /^09\d{8}$/,
  identification: /^(\d{10}|\d{13})$/,
  message: /^(?=[\s\S]{10,1000}$)(?=[\s\S]*[\p{L}\p{N}])[\s\S]+$/u,
};

export const messages = Object.freeze({
  name: 'El nombre debe tener de 3 a 80 caracteres y solo letras, espacios, guion o apóstrofo (sin números).',
  lastName:
    'Los apellidos deben tener de 3 a 80 caracteres y solo letras, espacios, guion o apóstrofo (sin números).',
  company:
    'El nombre del proveedor debe tener de 3 a 150 caracteres e incluir letras.',
  email:
    'Escribe un correo válido, por ejemplo nombre@correo.com, de hasta 120 caracteres.',
  address: 'Escribe una dirección y ciudad de 10 a 300 caracteres.',
  phone: 'El teléfono debe tener 10 dígitos y empezar en 09.',
  identification: 'Ingresa una cédula de 10 dígitos o un RUC de 13 dígitos.',
  deliveryMode: 'La tienda realiza únicamente envíos a domicilio.',
  subject: 'Selecciona el motivo de tu consulta.',
  message:
    'Escribe un mensaje de 10 a 1000 caracteres que incluya letras o números.',
  consent: 'Marca la casilla para confirmar antes de continuar.',
  required: 'Completa este campo.',
});

// Campos que solo admiten dígitos mientras se escribe.
export const NUMERIC_RULES = Object.freeze({ phone: 10, identification: 13 });

export function onlyDigits(value, max) {
  const digits = String(value ?? '').replace(/\D+/g, '');
  return max ? digits.slice(0, max) : digits;
}

// Devuelve '' si el valor es válido o el mensaje en español si no lo es.
// `rule` puede diferir del nombre del campo (p. ej. un proveedor usa la regla "company").
export function validateField(rule, value, checked = false) {
  const text = String(value ?? '').trim();
  let valid = true;
  if (rule in patterns) valid = patterns[rule].test(text);
  if (rule === 'deliveryMode') valid = text === 'ENVIO';
  if (rule === 'subject')
    valid = [
      'Tallas',
      'Mi pedido',
      'Devoluciones',
      'Consulta general',
    ].includes(text);
  if (rule === 'consent') valid = checked;
  return valid ? '' : (messages[rule] ?? messages.required);
}
