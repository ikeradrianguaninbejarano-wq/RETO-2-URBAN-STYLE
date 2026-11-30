import { escape as e } from './format.js';
export function requestList({data,pagination}) {
  return `<p>${pagination.total} solicitudes · Más recientes primero</p><div class="request-list">${data.length?data.map(row=>`<article class="business-card"><h3>Solicitud #${row.codMensaje} · ${e(row.motivo)}</h3><p>${e(new Date(row.fechaEnvio).toLocaleString('es-EC',{timeZone:'America/Guayaquil'}))} · ${e(row.nombre)} · ${e(row.correo)}</p><p class="request-message">${e(row.mensaje)}</p><p>Estado: ${e(row.status)}</p>${row.response?`<p><strong>Respuesta enviada:</strong> ${e(row.response)}</p>`:''}<button type="button" class="button" data-request-id="${row.codMensaje}">Responder solicitud</button></article>`).join(''):'<p class="empty-state">No hay solicitudes para tu área.</p>'}</div><nav class="catalog-pagination" aria-label="Páginas de solicitudes"><button data-page="${pagination.page-1}" ${pagination.page<=1?'disabled':''}>Anterior</button><span>Página ${pagination.page} de ${Math.max(1,pagination.totalPages)}</span><button data-page="${pagination.page+1}" ${pagination.page>=pagination.totalPages?'disabled':''}>Siguiente</button></nav>`;
}
export function operationsHelp(tab) {
  const help={
    inventario:['Cómo funciona el inventario','Cada SKU identifica una prenda, talla y color. Las recepciones crean lotes y entradas. Solo las unidades en buen estado se venden. Al confirmar un pago, FIFO descuenta primero los lotes más antiguos. El kardex conserva entradas, salidas y saldos. Un pedido pendiente no reserva stock. Los ajustes requieren motivo y no borran el historial. Se avisa cuando el disponible llega al mínimo o baja de él.'],
    catalogos:['Qué administra este módulo','Categoría: clasificación de productos. Marca: fabricante o marca comercial. Talla y color: opciones para variantes. Motivo: razón de un ajuste. Proveedor: quien abastece la tienda. Estas fichas no aumentan el stock: usa Compras y recepciones.'],
    pedidos:['Cómo preparar y entregar','Primero se verifica el pago. Después se sigue Pendiente → Preparada → Enviada → Entregada. Selecciona el pedido para cargar su estado. Al enviarlo debes indicar transportista y guía. La entrega no descuenta existencias otra vez.'],
    solicitudes:['Cómo responder','Selecciona una solicitud del listado y pulsa Enviar respuesta. El cliente podrá leerla en Mi cuenta. Esta acción no envía un correo electrónico.'],
  }[tab];
  return help?`<details class="business-card operations-help"><summary>${help[0]}</summary><p>${help[1]}</p></details>`:'';
}
