import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { fn, hash } from '@ember/helper';
import { LinkTo } from '@ember/routing';
import { modifier } from 'ember-modifier';
import UxBadge from 'frontend/components/ui/ux-badge';
import UxEmpty from 'frontend/components/ui/ux-empty';
import UxPages from 'frontend/components/ui/ux-pages';
import CardWallet from 'frontend/components/cuenta/card-wallet';
import InvoiceList from 'frontend/components/cuenta/invoice-list';
import InvoiceSheet from 'frontend/components/cuenta/invoice-sheet';
import RequestReplies from 'frontend/components/cuenta/request-replies';
import RequestForm from 'frontend/components/cuenta/request-form';
import ProfileForms from 'frontend/components/cuenta/profile-forms';
import money from 'frontend/helpers/money';
import formatDate from 'frontend/helpers/format-date';
import eq from 'frontend/helpers/eq';
import { myOrders, currentUser } from 'frontend/utils/auth';
import { api } from 'frontend/utils/api';
import { loadInvoices } from 'frontend/utils/invoices';
import { invoice as loadInvoice } from 'frontend/utils/business';
import { loadProducts } from 'frontend/utils/catalog';
import { accountKey } from 'frontend/utils/session';
import { writeSession } from 'frontend/utils/storage';

const TABS = [
  ['pedidos', 'Mis pedidos'],
  ['facturas', 'Mis facturas'],
  ['tarjetas', 'Mis tarjetas'],
  ['consultas', 'Mis consultas'],
  ['perfil', 'Mis datos'],
];

// Mi cuenta del cliente: pedidos, facturas, tarjetas, consultas y datos.
export default class CustomerAccount extends Component {
  @service session;
  @service router;
  @service feedback;
  @tracked data = null;
  @tracked error = '';
  @tracked busy = true;
  @tracked page = 1;
  @tracked replies = 0;
  @tracked invoice = null;
  @tracked loadedUser = null;
  #version = 0;
  #tab = this.args.tab;

  get user() {
    return this.loadedUser || this.args.user;
  }

  get tab() {
    return this.args.tab;
  }

  get firstName() {
    return this.user.name.split(' ')[0];
  }

  get tabs() {
    return TABS.map(([id, label]) => ({
      id,
      label:
        id === 'consultas' && this.replies
          ? `${label} · ${this.replies} con respuesta`
          : label,
      current: id === this.tab ? 'page' : undefined,
    }));
  }

  get orders() {
    const images = this.data?.images || {};
    return (this.data?.data || []).map((order) => ({
      ...order,
      preview: order.items
        .slice(0, 3)
        .map((line) => ({ ...line, image: images[line.variantId] })),
      more: order.items.length > 3,
      showDelivery: order.status !== 'CANCELADA',
      action:
        order.status === 'PENDIENTE'
          ? 'Continuar / ver pedido'
          : 'Ver seguimiento',
    }));
  }

  load = modifier((element, [tab, page]) => {
    Promise.resolve([tab, page]).then(() => this.render());
  });

  // Las respuestas de la tienda se consultan cada 15 s y al volver a la pestaña.
  poll = modifier((element, [tab]) => {
    if (tab !== 'consultas') return;
    const refresh = () =>
      !document.hidden && this.refreshReplies().catch(() => {});
    const timer = setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  });

  countReplies = modifier(() => {
    api
      .get('/solicitudes/mias?limit=100')
      .then(
        (recent) =>
          (this.replies = recent.data.filter((r) => r.response).length),
      )
      .catch(() => {});
  });

  async render() {
    if (this.#tab !== this.tab) {
      // Nueva sección: se empieza desde la primera página.
      this.#tab = this.tab;
      this.data = null;
      this.invoice = null;
      if (this.page !== 1) {
        this.page = 1;
        return;
      }
    }
    const version = ++this.#version;
    this.busy = true;
    this.error = '';
    try {
      let data = null;
      if (this.tab === 'pedidos') {
        data = await myOrders(this.page);
        const images = {};
        try {
          for (const p of await loadProducts())
            for (const v of p.variants) images[v.variantId] = p.image;
        } catch {
          /* Las fotos son opcionales. */
        }
        data = { ...data, images };
      } else if (this.tab === 'facturas') {
        data = await loadInvoices(this.page, true);
      } else if (this.tab === 'consultas') {
        data = await api.get(`/solicitudes/mias?page=${this.page}&limit=10`);
      } else if (this.tab === 'perfil') {
        this.loadedUser = await currentUser();
        this.session.refresh();
      }
      if (version === this.#version) this.data = data;
    } catch (error) {
      if (version === this.#version) this.error = error.message;
    } finally {
      if (version === this.#version) this.busy = false;
    }
  }

  async refreshReplies() {
    if (this.tab !== 'consultas') return;
    this.data = await api.get(`/solicitudes/mias?page=${this.page}&limit=10`);
  }

  @action refresh() {
    this.refreshReplies().catch((error) => (this.error = error.message));
  }

  @action goTo(page) {
    this.page = page;
  }

  @action async openInvoice(id) {
    try {
      this.invoice = await loadInvoice(Number(id));
      Promise.resolve().then(() =>
        document
          .getElementById('account-invoice-preview')
          ?.scrollIntoView({ behavior: 'smooth' }),
      );
    } catch (error) {
      this.error = error.message;
    }
  }

  // Abre el pedido sin poner su código privado en la URL.
  @action openOrder(token) {
    const key = accountKey('urban-order-lookup');
    if (!key || !writeSession(key, token)) {
      this.feedback.fail(
        new Error(
          'Permite sessionStorage para abrir el comprobante sin exponer su código en la dirección.',
        ),
      );
      return;
    }
    this.router.transitionTo('cliente.pedido');
  }

  <template>
    <div class="ux-account" {{this.countReplies}} {{this.poll this.tab}}>
      <div class="ux-heading">
        <div>
          <p class="eyebrow">TU ESPACIO / URBAN STYLE</p>
          <h1>Hola, {{this.firstName}}</h1>
          <p>Tus compras, tus consultas y tus datos, a mano.</p>
        </div>
        <LinkTo class="ux-secondary" @route="catalogo">Explorar prendas ↗</LinkTo>
      </div>
      <nav class="ux-tabbar" aria-label="Secciones de mi cuenta">
        {{#each this.tabs as |t|}}
          <LinkTo
            @route="cliente.mi-cuenta"
            @query={{hash vista=t.id}}
            aria-current={{t.current}}
          >{{t.label}}</LinkTo>
        {{/each}}
      </nav>
      <div id="customer-feedback" role="status" aria-live="polite">
        {{#if this.error}}<div
            class="ux-notice ux-error"
            role="alert"
          >{{this.error}}</div>{{/if}}
      </div>
      <div
        id="customer-content"
        aria-busy={{if this.busy "true" "false"}}
        {{this.load this.tab this.page}}
      >
        {{#if (eq this.tab "pedidos")}}
          {{#if this.data}}
            {{#if this.orders.length}}
              <div class="ux-account-grid">
                {{#each this.orders as |r|}}
                  <article class="ux-order-card">
                    <div class="ux-order-head">
                      <div><h3>Pedido #{{r.id}}</h3><p>{{formatDate
                            r.created_at
                          }}</p></div>
                      <strong>{{money r.total}}</strong>
                    </div>
                    <div class="ux-actions"><UxBadge
                        @value={{r.status}}
                      /><UxBadge @value={{r.paymentStatus}} />{{#if
                        r.showDelivery
                      }}<UxBadge
                          @value={{r.deliveryStatus}}
                          @delivery={{true}}
                        />{{/if}}</div>
                    <div class="ux-order-items">
                      {{#each r.preview as |l|}}
                        <span>{{#if l.image}}<img
                              src={{l.image}}
                              alt=""
                              width="48"
                              height="56"
                              loading="lazy"
                            />{{/if}}{{l.name}}
                          ·
                          {{l.size}}
                          /
                          {{l.color}}
                          ×
                          {{l.quantity}}</span>
                      {{/each}}
                      {{#if r.more}}<span>Y más prendas</span>{{/if}}
                    </div>
                    <button
                      type="button"
                      class="button"
                      {{on "click" (fn this.openOrder r.token)}}
                    >{{r.action}}</button>
                  </article>
                {{/each}}
              </div>
            {{else}}
              <UxEmpty
                @title="Tu próxima historia empieza aquí"
                @text="Todavía no tienes pedidos. Explora la colección y encuentra tus prendas."
              />
            {{/if}}
            <UxPages
              @pagination={{this.data.pagination}}
              @onPage={{this.goTo}}
            />
          {{else if this.busy}}
            Consultando tu información…
          {{/if}}
        {{else if (eq this.tab "facturas")}}
          {{#if this.data}}
            <InvoiceList
              @result={{this.data}}
              @personal={{true}}
              @onOpen={{this.openInvoice}}
              @onPage={{this.goTo}}
            />
          {{/if}}
          <div id="account-invoice-preview">
            {{#if this.invoice}}
              <InvoiceSheet @invoice={{this.invoice}} @printable={{true}} />
            {{/if}}
          </div>
        {{else if (eq this.tab "tarjetas")}}
          <CardWallet @payment={{false}} />
        {{else if (eq this.tab "consultas")}}
          {{#if this.data}}
            <div data-requests-list>
              <button
                type="button"
                class="ux-secondary"
                {{on "click" this.refresh}}
              >Actualizar respuestas</button>
              {{#each this.data.data as |r|}}
                <article class="ux-card">
                  <div class="ux-card-heading">
                    <h2>Consulta #{{r.codMensaje}} · {{r.motivo}}</h2>
                    <UxBadge @value={{r.status}} />
                  </div>
                  <p class="ux-muted">{{formatDate r.fechaEnvio}}{{#if
                      r.orderId
                    }}
                      · Pedido #{{r.orderId}}{{/if}}</p>
                  <p class="ux-message">{{r.mensaje}}</p>
                  <RequestReplies @request={{r}} />
                </article>
              {{else}}
                <UxEmpty
                  @title="Estamos para ayudarte"
                  @text="Tus consultas y las respuestas de la tienda aparecerán aquí."
                />
              {{/each}}
            </div>
            <UxPages
              @pagination={{this.data.pagination}}
              @onPage={{this.goTo}}
            />
            <RequestForm @onSent={{this.refresh}} />
          {{/if}}
        {{else}}
          <ProfileForms @user={{this.user}} />
        {{/if}}
      </div>
    </div>
  </template>
}
