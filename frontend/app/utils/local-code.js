export function localCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('');
}
