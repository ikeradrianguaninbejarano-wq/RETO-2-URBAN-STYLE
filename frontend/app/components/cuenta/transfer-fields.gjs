import BankDetails from 'frontend/components/cuenta/bank-details';

<template>
  <BankDetails />
  <label class="transfer-reference">Referencia del comprobante (obligatoria)<input
      name="transferReference"
      maxlength="40"
      required
      autocomplete="off"
      placeholder="Ej. TRANS-20261129-001"
    /></label>
  <label class="check"><input
      type="checkbox"
      name="transferAcknowledged"
    /><span>Confirmo que realicé esta transferencia (demostración, sin dinero
      real). El pago se confirma al finalizar la compra.</span></label>
</template>
