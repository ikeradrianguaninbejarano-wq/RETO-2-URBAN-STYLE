import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';
import money from 'frontend/helpers/money';

const day = (value) => String(value).slice(0, 10);

// Listado de facturas (del cliente o de la tienda) con paginación.
export default class InvoiceList extends Component {
  get p() {
    return this.args.result.pagination;
  }

  get pages() {
    return Math.max(1, this.p.totalPages);
  }

  get first() {
    return this.p.page <= 1;
  }

  get last() {
    return this.p.page >= this.p.totalPages;
  }

  get previous() {
    return this.p.page - 1;
  }

  get next() {
    return this.p.page + 1;
  }

  <template>
    <div class="invoice-list-heading"><p role="status">{{this.p.total}}
        {{if
          @personal
          "comprobantes de tus compras"
          "facturas emitidas"
        }}</p><span>Importes en USD</span></div>
    {{#if @result.data.length}}
      <div class="invoice-cards">
        {{#each @result.data as |item|}}
          <article class="invoice-card">
            <div class="invoice-card-top"><span
                class="invoice-status"
              >{{item.status}}</span><span>{{day item.date}}</span></div>
            <h3>{{item.number}}</h3>
            <p>ID interno de factura:
              <strong>{{item.id}}</strong>
              · Pedido #{{item.orderId}}</p>
            <strong>{{money item.total}}</strong>
            <button
              type="button"
              class="button"
              aria-label="Ver factura {{item.number}}"
              {{on "click" (fn @onOpen item.id)}}
            >VER FACTURA ↗</button>
          </article>
        {{/each}}
      </div>
    {{else}}
      <div class="invoice-empty">
        <h3>Todavía no hay facturas</h3>
        <p>Cuando tu pago esté confirmado, abre el pedido en Mis pedidos y pulsa
          Emitir factura. Aquí podrás consultarla y descargarla.</p>
      </div>
    {{/if}}
    <nav class="catalog-pagination" aria-label="Páginas de facturas">
      <button
        type="button"
        disabled={{this.first}}
        {{on "click" (fn @onPage this.previous)}}
      >Anterior</button>
      <span>Página {{this.p.page}} de {{this.pages}}</span>
      <button
        type="button"
        disabled={{this.last}}
        {{on "click" (fn @onPage this.next)}}
      >Siguiente</button>
    </nav>
  </template>
}
