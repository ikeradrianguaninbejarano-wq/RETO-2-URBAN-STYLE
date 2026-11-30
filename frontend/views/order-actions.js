import { invoiceView } from './business.js';
export const printableInvoice = result => invoiceView(result) + '<button class="button" data-print-invoice type="button">Imprimir / guardar PDF</button>';
export const cancelOrderAction = () => '<p><button class="text-button" type="button" data-cancel-order>Cancelar pedido pendiente</button></p>';
export const invoiceSection = () => '<section id="customer-invoice"><h2>Mi factura</h2></section>';
export const issueInvoiceForm = () => '<h2>Emitir mi factura</h2><form data-invoice-form class="auth-form"><label for="billing-identification">Identificación del comprador</label><input id="billing-identification" name="identification" pattern="[A-Za-z0-9-]{5,30}" maxlength="30" required><button class="button" type="submit">Emitir factura</button><p>La identificación se conservará en la factura emitida.</p></form>';
