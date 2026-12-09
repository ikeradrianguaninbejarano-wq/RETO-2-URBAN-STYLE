import Component from '@glimmer/component';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import InvoiceList from 'frontend/components/cuenta/invoice-list';
import InvoiceSheet from 'frontend/components/cuenta/invoice-sheet';
import { invoice } from 'frontend/utils/business';

export default class AdminFacturas extends Component {
  @service workspace;
  @tracked selected = null;

  @action async open(id) {
    try {
      this.selected = await invoice(Number(id));
      Promise.resolve().then(() =>
        document
          .getElementById('ux-invoice-preview')
          ?.scrollIntoView({ behavior: 'smooth' }),
      );
    } catch (error) {
      this.workspace.notify(error.message, true);
    }
  }

  <template>
    {{pageTitle "Facturación"}}
    <section class="section wrap" id="panel-content">
      <WorkspaceBack />
      <ModuleHeading
        @title="Comprobantes"
        @description="Documentos académicos de los pedidos confirmados."
      />
      <InvoiceList
        @result={{@model.result}}
        @onOpen={{this.open}}
        @onPage={{@controller.goTo}}
      />
      <div id="ux-invoice-preview">
        {{#if this.selected}}
          <InvoiceSheet
            @invoice={{this.selected}}
            @printable={{true}}
            @printLabel="Imprimir / guardar PDF"
          />
        {{/if}}
      </div>
    </section>
  </template>
}
