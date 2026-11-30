// Modules and fetch need HTTP(S). Display clear instructions for a direct file open.
if (location.protocol === 'file:') {
  const note = document.createElement('div');
  note.className = 'local-notice';
  note.setAttribute('role', 'alert');
  note.textContent = 'Abre frontend con Live Server o Abrir-Tienda.cmd e inicia también la API de Urban Style. La tienda necesita una dirección HTTP para cargar módulos y consultar sus datos.';
  document.body.prepend(note);
}
