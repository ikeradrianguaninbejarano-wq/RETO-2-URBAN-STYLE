// Imprime (o guarda como PDF) solo el documento indicado, p. ej. una factura.
export function printElement(element) {
  if (!element) return;
  let section = document.getElementById('print-document');
  if (!section) {
    section = document.createElement('section');
    section.id = 'print-document';
  }
  document.body.append(section);
  section.replaceChildren(element.cloneNode(true));
  section.hidden = false;
  try {
    window.print();
  } finally {
    section.hidden = true;
  }
}
