import BankDetails from 'frontend/components/cuenta/bank-details';

<template>
  <BankDetails />
  <label class="transfer-reference">Referencia del comprobante<input
      name="transferReference"
      maxlength="40"
      pattern="[A-Za-z0-9\-]{6,40}"
      placeholder="Ej. TRANS-20261129-001"
    /></label>
  <label class="check"><input
      type="checkbox"
      name="transferAcknowledged"
    /><span>Confirmo los datos de esta transferencia de demostración.</span></label>
</template>
