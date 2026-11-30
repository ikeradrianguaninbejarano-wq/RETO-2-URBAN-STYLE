export function paginationView({ page, totalPages }) {
  if (totalPages < 2) return '';
  const button = (number, label, disabled = false) =>
    `<button type="button" data-page="${number}"${disabled ? ' disabled' : ''}${number === page && !disabled ? ' aria-current="page"' : ''}>${label}</button>`;
  const numbers = new Set([1, totalPages]);
  if (totalPages <= 8) for (let n = 1; n <= totalPages; n++) numbers.add(n);
  for (let n = Math.max(1, page - 2); n <= Math.min(totalPages, page + 2); n++) numbers.add(n);
  let previous = 0;
  const links = [...numbers].sort((a, b) => a - b).map(n => {
    const gap = previous && n - previous > 1 ? '<span aria-hidden="true">…</span>' : '';
    previous = n;
    return gap + button(n, String(n));
  }).join('');
  return button(page - 1, 'Anterior', page === 1) + links + button(page + 1, 'Siguiente', page === totalPages);
}
