// Nombres legibles de las columnas que devuelve la API en las consultas del panel.
const LABELS = {
  codVariante: 'Variante',
  numVenta: 'Pedido',
  numCompra: 'Compra',
  numFacturaVenta: 'Factura',
  numeroDocumento: 'Documento',
  fechaEmision: 'Emisión',
  nombreComprador: 'Comprador',
  identificacionComprador: 'Identificación',
  codProveedor: 'Proveedor',
  codPersonal: 'Responsable',
  fechaCompra: 'Fecha',
  codEstadoCompra: 'Estado',
  codLote: 'Lote',
  cantidad: 'Cantidad',
  costoUnitario: 'Costo unitario',
  precioUnitario: 'Precio unitario',
  stock_actual: 'Disponible',
  stock_fisico: 'Físico',
  stock_minimo: 'Mínimo',
  requiere_reposicion: 'Reponer',
  cantidad_disponible: 'Existencias',
  fecha_movimiento: 'Fecha',
  num_movimiento: 'Movimiento',
  cod_variante: 'Variante',
  cod_lote: 'Lote',
  nombre: 'Nombre',
  correo: 'Correo',
  telefono: 'Teléfono',
  direccion: 'Dirección',
  importe: 'Importe',
  impuestos: 'IVA',
  total: 'Total',
  subtotal: 'Subtotal',
  descuentoTotal: 'Descuento',
  costoEnvio: 'Envío',
  claveOperacion: 'Referencia de operación',
  numDevolucionVenta: 'Devolución',
  numReembolso: 'Reembolso',
  estado: 'Estado',
  condicion: 'Condición',
};

// Las claves que ya son texto legible (con espacios o mayúscula inicial) se muestran tal cual.
export const label = (key) =>
  LABELS[key] ??
  (/\s|^[A-ZÁÉÍÓÚÑ]/.test(String(key))
    ? String(key)
    : String(key)
        .replaceAll('_', ' ')
        .replace(/([A-Z])/g, ' $1'));

export const cellValue = (v) =>
  v === null || v === undefined
    ? '—'
    : typeof v === 'object'
      ? JSON.stringify(v)
      : typeof v === 'boolean'
        ? v
          ? 'Sí'
          : 'No'
        : String(v);

// Importes en dólares que la base de datos devuelve como decimales (no centavos).
export const decimal = (value) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(
    Number(value ?? 0),
  );
