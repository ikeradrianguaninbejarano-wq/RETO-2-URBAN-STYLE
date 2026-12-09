import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { fn } from '@ember/helper';

// Paginación numerada del catálogo (Anterior · 1 … 4 5 6 … 10 · Siguiente).
export default class PaginationNav extends Component {
  get items() {
    const { page, totalPages } = this.args.pagination;
    const numbers = new Set([1, totalPages]);
    if (totalPages <= 8) for (let n = 1; n <= totalPages; n++) numbers.add(n);
    for (
      let n = Math.max(1, page - 2);
      n <= Math.min(totalPages, page + 2);
      n++
    )
      numbers.add(n);
    let previous = 0;
    return [...numbers]
      .sort((a, b) => a - b)
      .map((number) => {
        const gap = previous && number - previous > 1;
        previous = number;
        return { number, gap, current: number === page ? 'page' : undefined };
      });
  }

  get previous() {
    return this.args.pagination.page - 1;
  }

  get next() {
    return this.args.pagination.page + 1;
  }

  get first() {
    return this.args.pagination.page === 1;
  }

  get last() {
    return this.args.pagination.page === this.args.pagination.totalPages;
  }

  <template>
    {{#if @pagination.totalPages}}
      <button
        type="button"
        disabled={{this.first}}
        {{on "click" (fn @onPage this.previous)}}
      >Anterior</button>
      {{#each this.items as |item|}}
        {{#if item.gap}}<span aria-hidden="true">…</span>{{/if}}
        <button
          type="button"
          aria-current={{item.current}}
          {{on "click" (fn @onPage item.number)}}
        >{{item.number}}</button>
      {{/each}}
      <button
        type="button"
        disabled={{this.last}}
        {{on "click" (fn @onPage this.next)}}
      >Siguiente</button>
    {{/if}}
  </template>
}
