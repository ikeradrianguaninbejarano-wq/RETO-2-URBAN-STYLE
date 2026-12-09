// Iconos del panel del personal (trazos SVG del diseño original).
const PATHS = {
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  reportes: 'M4 20V12h3v8M10 20V7h3v13M16 20V3h3v17',
  pedidos: 'm3 7 9-4 9 4-9 4Zm0 0v10l9 4 9-4V7M12 11v10',
  facturas: 'M5 3h14v18l-3-2-4 2-4-2-3 2ZM8 8h8M8 12h6',
  inventario: 'm3 7 9-4 9 4-9 4ZM3 12l9 4 9-4M3 17l9 4 9-4',
  compras: 'M2 3h3l3 13h11l3-9H6M9 21h.01M18 21h.01',
  posventa: 'M9 5 3 11l6 6M3 11h12a6 6 0 0 1 6 6',
  solicitudes:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M18 4a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-4',
  catalogos: 'm3 3 10 0 8 8-10 10-8-8ZM7 7h.01',
  tablas: 'M3 3h18v18H3ZM3 9h18M3 15h18M9 3v18M15 3v18',
  products: 'm4 3 5 2h6l5-2 3 6-5 3v9H6v-9L1 9Z',
  logout: 'M9 4H3v16h6M13 8l4 4-4 4M7 12h14',
};

const pathFor = (name) => PATHS[name] || PATHS.solicitudes;

<template>
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
  ><path d={{pathFor @name}}></path></svg>
</template>
