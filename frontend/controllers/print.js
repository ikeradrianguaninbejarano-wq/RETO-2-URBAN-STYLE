// Receives rendered view markup; this controller only controls the browser action.
export function printDocument(html) {
  let section = document.querySelector('#print-document');
  if (!section) { section = document.createElement('section'); section.id = 'print-document'; document.body.append(section); }
  document.body.append(section);
  section.innerHTML = html; section.hidden = false;
  try { window.print(); } finally { section.hidden = true; }
}
