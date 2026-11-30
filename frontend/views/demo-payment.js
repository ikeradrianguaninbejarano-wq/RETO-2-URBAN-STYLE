import {walletRoot} from './cards.js';
import {bankDetails} from './transfer.js';
export const demoCardPicker=()=>walletRoot();
export const transferFields=()=>`${bankDetails()}<label class="transfer-reference">Referencia del comprobante<input name="transferReference" maxlength="40" pattern="[A-Za-z0-9-]{6,40}" placeholder="Ej. TRANS-20261129-001"></label><label class="check"><input type="checkbox" name="transferAcknowledged"><span>Confirmo los datos de esta transferencia de demostración.</span></label>`;
export const demoPaymentForm=(method='TARJETA')=>`<form data-demo-payment data-payment-method="${method}" class="checkout-form">${method==='TRANSFERENCIA'?transferFields():demoCardPicker()}<button type="submit" class="button">CONFIRMAR PAGO</button><p class="form-result" role="status"></p></form>`;
