// Data conversion belongs to the model; DOM events and rendering remain separate.
export function toCents(value) {
  const text = String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text))
    throw new Error(
      'El importe debe tener hasta dos decimales y no ser negativo.',
    );
  const [whole, fraction = ''] = text.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents > 2147483647)
    throw new Error('El importe supera el límite permitido.');
  return cents;
}
export function csv(rows) {
  if (!rows.length) return '';
  const quote = (value) =>
    '"' +
    String(value ?? '')
      .replace(/^[\s\uFEFF]*[=+@-]/u, "'$&")
      .replaceAll('"', '""') +
    '"';
  const keys = Object.keys(rows[0]);
  return (
    '\uFEFF' +
    [
      keys,
      ...rows.map((row) =>
        keys.map((key) =>
          typeof row[key] === 'object' && row[key] !== null
            ? JSON.stringify(row[key])
            : row[key],
        ),
      ),
    ]
      .map((row) => row.map(quote).join(','))
      .join('\r\n')
  );
}
