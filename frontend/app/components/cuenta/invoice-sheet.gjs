import Component from '@glimmer/component';
import { action } from '@ember/object';
import { on } from '@ember/modifier';
import { decimal } from 'frontend/utils/labels';
import { printElement } from 'frontend/utils/print';

const slice10 = (value) => String(value ?? '').slice(0, 10);

// Factura de compra (GET /facturas/:id o /pedidos/:codigo/factura) con impresión.
export default class InvoiceSheet extends Component {
  get d() {
    return this.args.invoice.document;
  }

  get items() {
    return this.args.invoice.items.map((l) => ({
      ...l,
      price: decimal(l.precioUnitario),
      discount: decimal(l.descuentoImporte),
      tax: decimal(l.impuesto),
      total: decimal(
        Number(l.precioUnitario) * l.cantidad -
          Number(l.descuentoImporte) +
          Number(l.impuesto),
      ),
    }));
  }

  @action print() {
    printElement(document.getElementById(this.sheetId));
  }

  get sheetId() {
    return `invoice-${this.d.numFacturaVenta}`;
  }

  <template>
    <article class="invoice-sheet" id={{this.sheetId}}>
      <div class="invoice-header">
        <div><p class="eyebrow">URBAN STYLE</p><h1>Factura de compra</h1></div>
        <div>
          <strong>{{this.d.numeroDocumento}}</strong>
          <p>ID interno de factura: {{this.d.numFacturaVenta}}</p>
          <p>Emisión: {{slice10 this.d.fechaEmision}}</p>
          <p>Pedido {{this.d.numVenta}} · {{this.d.estado}}</p>
        </div>
      </div>
      <h2>Datos del comprador</h2>
      <p>{{this.d.nombreComprador}} · {{this.d.identificacionComprador}}</p>
      <p>{{this.d.direccionComprador}}<br />{{this.d.correoComprador}}</p>
      <div class="table-scroll">
        <table>
          <caption>Detalle de la factura</caption>
          <thead><tr><th>Prenda / SKU</th><th>Talla / color</th><th
              >Cant.</th><th>Precio sin IVA</th><th>Descuento</th><th
              >IVA</th><th>Total</th></tr></thead>
          <tbody>
            {{#each this.items as |l|}}
              <tr><td>{{l.descripcionProducto}}<br />{{l.skuVendido}}</td><td
                >{{l.tallaVendida}}
                  /
                  {{l.colorVendido}}</td><td>{{l.cantidad}}</td><td
                >{{l.price}}</td><td>{{l.discount}}</td><td>{{l.tax}}</td><td
                >{{l.total}}</td></tr>
            {{/each}}
          </tbody>
        </table>
      </div>
      <dl class="invoice-totals">
        <div><dt>Subtotal sin IVA</dt><dd>{{decimal this.d.subtotal}}</dd></div>
        <div><dt>Descuentos</dt><dd>{{decimal this.d.descuentoTotal}}</dd></div>
        <div><dt>IVA</dt><dd>{{decimal this.d.impuestos}}</dd></div>
        <div><dt>Envío</dt><dd>{{decimal this.d.costoEnvio}}</dd></div>
        <div><dt>Total USD</dt><dd><strong>{{decimal
                this.d.total
              }}</strong></dd></div>
      </dl>
      <p class="invoice-note">Comprobante de demostración. Los datos
        corresponden a la emisión original.</p>
    </article>
    {{#if @printable}}
      <button type="button" class="button" {{on "click" this.print}}>{{if
          @printLabel
          @printLabel
          "Descargar / imprimir factura"
        }}</button>
    {{/if}}
  </template>
}
