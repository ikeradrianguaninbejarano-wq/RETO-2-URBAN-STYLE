import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { hash } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import Icon from 'frontend/components/ui/icon';
import FieldError from 'frontend/components/ui/field-error';
import { validateField } from 'frontend/utils/validation';
import { saveMessage } from 'frontend/utils/messages';
import { customerRequest } from 'frontend/utils/experience';

const FIELDS = ['name', 'email', 'subject', 'message', 'consent'];
const SUBJECTS = ['Tallas', 'Mi pedido', 'Devoluciones', 'Consulta general'];

// Formulario de contacto. Un cliente con sesión envía una solicitud a su cuenta.
export default class ContactForm extends Component {
  @service session;
  @service feedback;
  @tracked errors = {};
  @tracked busy = false;
  @tracked key = 0;
  // Confirmación local: vive solo en este formulario y desaparece al cambiar de página.
  @tracked sent = '';

  get subjects() {
    return SUBJECTS;
  }

  get customer() {
    return this.session.isCustomer ? this.session.user : null;
  }

  get customerName() {
    const c = this.customer;
    return c ? [c.name, c.lastName].filter(Boolean).join(' ') : '';
  }

  check(field) {
    const message = validateField(field.name, field.value, field.checked);
    this.errors = { ...this.errors, [field.name]: message };
    return !message;
  }

  @action validate(event) {
    this.check(event.target);
  }

  @action revalidate(event) {
    this.sent = '';
    if (this.errors[event.target.name]) this.check(event.target);
  }

  @action async submit(event) {
    event.preventDefault();
    const form = event.target;
    const fields = FIELDS.map((name) => form.elements[name]);
    const invalid = fields.filter((field) => !this.check(field));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    this.busy = true;
    this.sent = '';
    try {
      const data = Object.fromEntries(new FormData(form));
      const result = this.customer
        ? await customerRequest({
            subject: data.subject,
            message: data.message.trim(),
          })
        : await saveMessage({
            name: data.name.trim(),
            email: data.email.trim(),
            subject: data.subject,
            message: data.message.trim(),
            consent: true,
          });
      form.reset();
      this.errors = {};
      this.key++;
      this.sent = confirmation(result.id);
    } catch (error) {
      const errors = { ...this.errors };
      for (const detail of error.detalles || [])
        errors[detail.campo] = detail.mensaje;
      this.errors = errors;
      this.feedback.fail(error);
    } finally {
      this.busy = false;
    }
  }

  describe = (name, extra) =>
    [extra, `${name}-error`].filter(Boolean).join(' ');
  invalid = (name) => (this.errors[name] ? 'true' : 'false');

  <template>
    <form
      novalidate
      id="contact"
      class="contact-form"
      {{on "submit" this.submit}}
    >
      <div class="field-pair">
        <div class="field"><label for="name">Nombre completo *</label><input
            id="name"
            name="name"
            type="text"
            required
            autocomplete="name"
            minlength="3"
            maxlength="80"
            placeholder="Tu nombre"
            value={{this.customerName}}
            aria-invalid={{this.invalid "name"}}
            aria-describedby={{this.describe "name"}}
            {{on "blur" this.validate}}
            {{on "input" this.revalidate}}
          /><FieldError @id="name-error" @message={{this.errors.name}} /></div>
        <div class="field"><label for="email">Correo electrónico *</label><input
            id="email"
            name="email"
            type="email"
            required
            autocomplete="email"
            maxlength="120"
            placeholder="tu@email.com"
            value={{this.customer.email}}
            readonly={{if this.customer true false}}
            aria-invalid={{this.invalid "email"}}
            aria-describedby={{this.describe "email"}}
            {{on "blur" this.validate}}
            {{on "input" this.revalidate}}
          /><FieldError
            @id="email-error"
            @message={{this.errors.email}}
          /></div>
      </div>
      <div class="field"><label for="subject">Motivo *</label><select
          name="subject"
          id="subject"
          required
          aria-invalid={{this.invalid "subject"}}
          aria-describedby={{this.describe "subject"}}
          {{on "change" this.validate}}
        ><option value="">Selecciona un motivo</option>
          {{#each this.subjects as |subject|}}<option
            >{{subject}}</option>{{/each}}
        </select><FieldError
          @id="subject-error"
          @message={{this.errors.subject}}
        /></div>
      <div class="field"><label for="message">Mensaje *</label><textarea
          id="message"
          name="message"
          rows="5"
          minlength="10"
          maxlength="1000"
          required
          placeholder="Cuéntanos en qué podemos ayudarte…"
          aria-invalid={{this.invalid "message"}}
          aria-describedby={{this.describe "message" "message-help"}}
          {{on "blur" this.validate}}
          {{on "input" this.revalidate}}
        ></textarea><FieldError
          @id="message-error"
          @message={{this.errors.message}}
        /></div>
      <label class="check"><input
          id="consent"
          type="checkbox"
          name="consent"
          required
          aria-invalid={{this.invalid "consent"}}
          aria-describedby={{this.describe "consent"}}
          {{on "change" this.validate}}
        /><span>He leído la
          <LinkTo @route="ayuda" @query={{hash seccion="privacidad"}}>política
            de privacidad</LinkTo>
          y acepto enviar esta consulta a la tienda. *</span></label>
      <FieldError @id="consent-error" @message={{this.errors.consent}} />
      <button class="button dark" type="submit" disabled={{this.busy}}>ENVIAR
        MENSAJE
        <Icon @name="3463f" /></button>
      {{#if this.sent}}
        <p class="form-result" id="contact-sent" role="status">{{this.sent}}</p>
      {{/if}}
      <p id="message-help" class="small muted">* Campos obligatorios. Entre 10 y
        1000 caracteres. Te responderemos pronto.</p>
    </form>
  </template>
}

export function confirmation(id) {
  return `¡Gracias! Recibimos tu consulta (referencia N.º ${String(id).slice(0, 8)}). Te responderemos pronto.`;
}
