# Correcciones de la auditoría frontend — Urban Style

Fecha de corte: 25 de noviembre de 2026.

## Resumen ejecutivo

No se confirmó ningún hallazgo crítico. Se corrigieron los defectos altos y medios que podían cerrarse contra el frontend y el contrato backend actual: sesión/pedidos, validación de roles, privacidad del código, escape, panel de productos respaldado por API, foco, orden responsive y contraste. `AUDITORIA_FRONTEND.md` se conservó sin cambios.

F-01 queda parcial: hay rutas reales para crear, editar y desactivar productos y se conectó esa gestión; el backend no lista marcas ni productos inactivos para administración. Tampoco se implementó un visor de todas las tablas o escritura de movimientos de inventario, pues no existen las operaciones backend necesarias. No se simularon esas funciones ni se añadieron CRUD genéricos.

## Hallazgos confirmados y correcciones

### F-01 — Panel administrativo incompleto

Estado: PARCIAL, corrección de productos aplicada; dependencias restantes documentadas.

Se confirmó en `server/routes/catalog.routes.js` que `POST /gestion/productos`, `PATCH/PUT /gestion/productos/:id` y `DELETE /gestion/productos/:id` requieren JWT y rol `admin`. `DELETE` desactiva lógicamente. `GET /productos` solo devuelve productos activos y `GET /categorias` devuelve categorías; no hay endpoint de marcas ni una lista admin de inactivos. Se añadió al panel gestión de productos activos, altas con categoría de la API, edición de nombre/descripción/precio base en centavos y desactivación lógica. El formulario informa que el `brandId` debe verificarse externamente y no altera IVA ni inventario.

El backend actual no define una consulta paginada, exclusiva de admin y saneada para todas las tablas. Tampoco define operaciones de entradas, salidas o ajustes de inventario: las rutas encontradas son consultas de stock/lotes/kardex y confirmación de ventas. El panel mantiene la consulta de existencias y no escribe el stock ni edita movimientos. Pendiente backend: endpoint de lectura administrativa con campos sensibles excluidos y paginación; búsqueda/listado de marcas y productos inactivos para un CRUD completo; operaciones de inventario trazables con datos y motivo validados.

### F-02 — 401, expiración e idempotencia

Estado: CORREGIDO en código; redirección real pendiente de prueba con API disponible.

`clearAuth()` ahora elimina solo la sesión. Los tokens de pedido incierto y confirmado sobreviven a 401, expiración y logout. El cliente conserva el estado HTTP 401 incluso si el cuerpo no es JSON; la UI de rutas protegidas redirige a login con retorno seguro. 429 permanece diferenciable y no dispara reintentos automáticos. Un token pendiente se elimina solo para respuestas definitivas de validación/no autorización seleccionadas; 401, 409, 429, red y 5xx lo conservan. Se comprueba que no se permita cambiar los datos de un pedido incierto ni crear otro con una firma distinta.

### F-03 — Roles del navegador

Estado: CORREGIDO en la autorización de interfaz; la autorización efectiva sigue siendo del backend.

Se sustituyó la condición “cualquier rol distinto de user” por un mapa explícito: `admin` puede gestionar usuarios/productos y consultar pedidos/inventario; `gestor_pedidos` consulta pedidos; `inventario` consulta existencias; `user` no tiene acceso al panel. `/auth/me` se consulta al proteger cada pantalla y se rechazan roles desconocidos, duplicados o combinaciones incompatibles. Las rutas administrativas continúan dependiendo de los guards del servidor.

### F-04 — Código de pedido en la URL

Estado: CORREGIDO.

El enlace de “Ver pedido” navega sin `codigo` en query string. El controlador transfiere el código seleccionado en `sessionStorage` y lo elimina después de una consulta correcta. La pantalla ya no lee el parámetro privado de la URL; conserva las vías de consulta manual y de reintento.

### F-05 — Escape e identificadores del panel

Estado: CORREGIDO.

Los identificadores numéricos de usuario, rol y producto se validan como enteros seguros positivos antes de insertarse en atributos. Los valores textuales interpolados en el nuevo formulario de productos y en las vistas de usuarios/roles se escapan. Las pruebas incluyen datos con comillas y markup.

### F-06 — Logout con error remoto

Estado: CORREGIDO en código.

El logout siempre limpia la sesión local. Si falla la revocación remota, el controlador lleva a login con un aviso explícito de que el servidor no confirmó la revocación; no deja la pantalla de cuenta presentando la sesión como activa. El carrito y las claves de reintento no se borran.

### F-07 — Documentación desactualizada

Estado: CORREGIDO para el contrato y el estado actual conocido.

Se actualizaron `README.md`, `docs/INTEGRACION_API.md` y `docs/PRUEBAS.md`: Bearer y `X-Correlation-Id` se describen según el código backend, las evidencias del 23 de noviembre quedan marcadas como históricas, y se registra que la API no respondió en el corte actual. Se documentan también las capacidades y dependencias del panel.

### F-08, F-09 y F-10 — Teclado, foco y orden móvil

Estado: CORREGIDOS y comprobados parcialmente en navegador.

El selector de categoría que refleja las pestañas no participa en el orden de tabulación ni en el árbol accesible. `main` conserva un contorno visible al recibir foco del enlace de salto. Se retiró el `grid-row` que colocaba el resumen de checkout antes del formulario en móvil. El recorrido en navegador confirmó el foco en `main` y un contorno `solid`; a 320 y 390 px el formulario queda antes del resumen.

### F-11 — Contraste de límites de controles

Estado: CORREGIDO por cálculo estático.

Se añadió `--control-line` solo a bordes de controles afectados, manteniendo el token de separadores visuales. `#777970` sobre `#f5f4ef` da 4.01:1, superior al mínimo 3:1 para contraste no textual. Falta medir los estados en DOM renderizado y modos de color forzado.

### F-12 — Paginación de portada y catálogo

Estado: DOCUMENTADA; requisito docente exacto pendiente de confirmación.

Se conservó la portada como vitrina de descubrimiento y el catálogo completo como página paginada a 10 productos, coherente con el enlace visible “Ver toda la colección”. No se alteró la presentación de inicio por una recomendación que el informe deja condicionada a la definición de “catálogo”.

### F-13 — Errores de campo y contador

Estado: CORREGIDO en markup/controlador; lector de pantalla pendiente.

Los errores de campo se anuncian con `aria-live="polite"` y `aria-atomic`. El contador actualiza su nombre accesible a “N unidades en la bolsa”. Falta comprobar los anuncios con lector de pantalla.

### F-14 — Foco tras cambiar cantidad

Estado: CORREGIDO y cubierto por prueba del controlador simulado.

El render conserva un selector estable del control de cantidad o del botón +/- y restaura el foco después de la respuesta de cotización, no antes del repintado final. La prueba simula el caso del botón sin `id`; falta repetir el recorrido en navegador con cotización disponible.

### F-18 — Semántica del enlace de bolsa

Estado: PARCIAL.

Se quitó `aria-haspopup="dialog"` de los enlaces de bolsa para no anunciar una ventana emergente como atributo del enlace de navegación progresiva. El enlace mantiene su destino de carrito y el comportamiento mejorado de vista rápida. Falta probarlo con lector de pantalla y confirmar si el profesor prefiere controles separados para navegación y apertura del diálogo.

## Pendientes de validación o dependencias

- API/CORS y recorridos autenticados reales: el GET de salud a `localhost:5050` expiró; no se inició el backend ni se escribieron datos.
- No se ejecutó CRUD contra base real. La prueba de productos usa respuestas HTTP simuladas; la verificación de roles y rutas del backend fue estática.
- El panel genérico de todas las tablas requiere endpoint admin paginado que excluya información sensible desde el servidor.
- Las entradas, salidas y ajustes de inventario requieren operaciones backend específicas y trazables. No se sobrescribió stock.
- Para productos inactivos/reactivación y selección de marca hace falta ampliar los DTO/rutas admin del backend.
- Lector de pantalla, teclado completo en panel/diálogos, contraste renderizado, objetivos táctiles y overflow dinámico requieren revisión manual.
- F-15 no se marca como incumplimiento confirmado: el tamaño táctil no se midió.
- F-16/F-17 son recomendaciones de arquitectura/cobertura de severidad baja y no se modificaron en esta corrección priorizada.

## Pruebas ejecutadas

- `npm.cmd test`: 32 pruebas aprobadas, 0 fallidas, con transporte API simulado y sin escrituras en backend.
- `node --check` sobre los 48 archivos JavaScript bajo `frontend/`: correcto.
- Suite estructural: imports ES, rutas de recursos, HTML, etiquetas, IDs y estilos relacionados.
- Contraste calculado para el borde añadido: 4.01:1.
- Navegador integrado, sin API funcional: index a 320, 390, 768 y 1440 px; catálogo a 390 px; checkout a 320, 390, 768 y 1440 px. No hubo overflow horizontal. En checkout móvil, el formulario quedó antes del resumen.
- Teclado: Tab al enlace de salto y activación; `main#contenido` recibió foco visible.
- No se guardaron capturas. La consola no se pudo evaluar en un recorrido autenticado/API real; no hubo prueba de lector de pantalla.

## Archivos modificados

- Frontend: `models/api.js`, `models/auth.js`, `models/catalog.js`, `models/orders.js`, `models/session.js`.
- Frontend: `controllers/auth.js`, `controllers/cart.js`, `controllers/common.js`, `controllers/order.js`, `controllers/panel.js`, `controllers/ui.js`, `controllers/validation.js`.
- Frontend: `views/auth.js`, `views/managed-products.js`, `views/users.js`.
- Frontend: `assets/css/components.css`, `assets/css/foundations.css`, `assets/css/layout.css`, `assets/css/pages.css`.
- Frontend: las 12 páginas HTML; categoría espejo de pestañas en `index.html` y `catalogo.html`, semántica del enlace de bolsa en las páginas.
- Pruebas: `tests/api.test.mjs`, `tests/auth.test.mjs`, `tests/structure.test.mjs`.
- Documentación: `README.md`, `docs/INTEGRACION_API.md`, `docs/PRUEBAS.md`.

No se modificaron `AUDITORIA_FRONTEND.md`, el backend, dependencias, configuración, base de datos ni datos. No se ejecutaron migraciones.

## Adaptación metodológica de arquitectura del 26 de noviembre de 2026

Este apartado amplía el registro histórico anterior. Se aplicaron criterios de separación de responsabilidades de las referencias, priorizando el Reto 2 del profesor, sin incorporar código, negocio o identidad del gimnasio.

Correcciones: plantillas de auth/order/business a vistas; acción de impresión a controllers/print.js; importes y CSV a models/business-data.js; estado de operaciones inciertas a models/operation-state.js. Las claves de pedido, comprobante y borrador incluyen ID de cuenta. El cliente HTTP no cierra otra sesión por un 401 tardío. Los formularios de operaciones recuperan datos y clave después de navegar, impiden cambiar un movimiento sin confirmar y bloquean envíos simultáneos desde el mismo formulario. Las tablas operativas admiten desplazamiento mediante teclado.

Archivos modificados: controllers/auth.js, business.js, checkout.js, common.js y order.js; models/api.js, orders.js, session.js y storage.js; views/auth.js y business.js; package.json y README. Nuevos: controllers/print.js, models/business-data.js, models/operation-state.js, views/order-actions.js, scripts/check-architecture.js, tests/architecture.test.js y tests/browser-architecture.mjs. Los HTML, CSS y fotografías se mantienen.

Pruebas ejecutadas: npm run check (55 módulos de producción, imports, MVC y recursos HTML); npm test (cuatro pruebas aprobadas); node --check (59 archivos del frontend). Edge con API Express y PostgreSQL aislados: admin, gestor_pedidos, inventario y user; cuenta y operaciones; anchos 320/390/768/1440 sin overflow global ni errores JavaScript. Se simuló perder la respuesta de un ajuste ya persistido, se restauró el formulario al cambiar de módulo y se reintentó: misma clave y un solo movimiento en la base aislada.

Las escrituras de integración se limitaron a urban_backend_auth_architecture, proceso PostgreSQL separado del negocio. No se usaron datos reales ni se modificó BDDProductos. El informe metodológico y los límites están en el backend hermano, docs/ARQUITECTURA_Y_ADAPTACION.md. No se declara una auditoría WCAG completa ni se publicó el proyecto. Los ZIP originales no se sobrescribieron.


## Interfaces por rol y facturación del 26 de noviembre de 2026

Paneles propios con bienvenida, navegación y tarjetas según función; administrador mantiene productos/usuarios, gestor prioriza pedidos/facturas/devoluciones e inventario existencias/recepciones. Mi cuenta añade tarjetas de facturas personales y consulta/impresión del detalle. Se enlazan módulos permitidos por URL y se conserva MVC. Nuevos modelos y vistas workspace/invoices, estilos workspace.css y pruebas workspace.test.js. Impresión traslada el documento al nivel de body para que sea visible en modo print; listado se actualiza después de emitir.

Validación: seis pruebas frontend, check de 59 módulos/imports/recursos; Edge con cuatro roles, emisión por gestor, consulta de cliente, impresión y tamaños 320/390/768/1440 sin overflow ni errores JavaScript. Backend: 46 pruebas y 22 de negocio sobre base separada. Evidencias sintéticas: .evidence/roles. Datos y facturas de BDDProductos intactos. Informe detallado en el backend hermano, docs/INTERFACES_ROLES_Y_FACTURACION.md.

## Compra, registro y alertas — 26 de noviembre de 2026

Se retiró del panel el editor «Nombres y descripciones de roles»; se mantienen creación de personal y asignación de roles. Se añadió un botón real de cerrar sesión en navegación de escritorio/móvil y en el espacio de trabajo para todos los roles. Crear cuenta regresa al inicio de sesión y conserva el destino de compra.

Se reorganizó la compra en bolsa → entrega → pago → revisión, con navegación de regreso, edición de datos, resumen de importes y confirmación. La bolsa lateral dirige a la bolsa completa. Inspiración metodológica de navegación: https://www.zara.com/ec/es/help-center/OnlinePurchases . Se conserva la identidad y el código de Urban Style. Los métodos se consultan a la API: transferencia y efectivo para retiro. La tarjeta se indica no disponible; no se simula un cobro. El método elegido aparece en el comprobante y se conserva en servidor.

Admin e inventario ven las prendas con stock vendible menor o igual al mínimo. El mínimo se configura por variante en Inventario, con el formulario «Configurar stock mínimo por talla y color». Las alertas se actualizan al abrir, al volver a la pestaña y cada 60 segundos con la página visible; también se pueden actualizar manualmente. No se envían correos ni notificaciones fuera de la aplicación.

Archivos afectados: views/users.js, controllers/panel.js, models/auth.js, controllers/auth.js, views/session.js, controllers/session-controls.js, controllers/common.js, views/workspace.js, views/stock-alerts.js, controllers/stock-alerts.js, models/business.js, views/business.js, controllers/business.js, controllers/validation.js, models/checkout.js, views/checkout.js, controllers/checkout.js, checkout.html, views/cart.js, views/purchase.js, assets/css/styles.css, assets/css/shopping.css y tests/browser-architecture.mjs.

Pruebas ejecutadas: check MVC, sintaxis e imports de 65 módulos, rutas de recursos HTML y seis pruebas frontend aprobadas. Edge con API y PostgreSQL aislados: cuatro roles, ausencia del editor de roles, botones de logout, registro sin sesión, nuevo login, bolsa lateral → bolsa completa, entrega, transferencia, cambio a retiro/efectivo, revisión, registro pendiente, bolsa vacía tras éxito y cierre de sesión real. Anchos 320, 390, 768 y 1440 sin desbordamiento horizontal; cero errores JavaScript. Evidencias sintéticas en .evidence/roles/compra-revision.png y compra-confirmada.png.

No se certifica una auditoría WCAG completa. Pendientes: integración de tarjeta, instrucciones bancarias definitivas para el cliente y despliegue. No se escribieron datos de pruebas en BDDProductos ni se sobrescribieron los ZIP. No se alteraron los hallazgos originales de AUDITORIA_FRONTEND.md.

## Implementación del 27 de noviembre de 2026: compra online y espacios de trabajo

Cliente entra por defecto al catálogo, conservando el destino cuando continúa una compra. Personal entra al panel y dispone de navegación laboral: herramientas, perfil y cerrar sesión, sin carrito, enlaces comerciales ni pie de tienda; su perfil no consulta compras personales. Se eliminó retiro y efectivo del checkout nuevo y se añadió identificación, dirección de envío y tarjeta ficticia claramente rotulada como simulador sin cobro real. Se conserva transferencia. El resultado del simulador lo decide el backend y se puede reintentar desde el pedido. Ver mi pedido transmite explícitamente la selección privada por cuenta.

Facturación completa identificación al consultar el pedido, muestra ID interno y mantiene apertura directa desde el listado. Entregas consulta el estado actual y ofrece solo la siguiente transición; transportistas precargados y guía obligatoria al enviar. Solicitudes presenta lista paginada por fecha con selección y Enviar respuesta. Proveedores ofrece selección y autocompleta contacto. Inventario selecciona SKU, muestra guía y confirma hora al actualizar alertas. Errores de formularios operativos quedan junto a la acción, sin UUID ni avisos globales duplicados.

Validaciones ejecutadas: check MVC/sintaxis/imports/recursos de 69 módulos y ocho pruebas frontend aprobadas. Edge contra API y PostgreSQL aislados: cuatro roles, perfil laboral sin navegación de compras, ajuste y reintento, alertas manuales, preparación/envío/entrega completos, envío de respuesta, emisión/consulta/impresión de facturas, compra con tarjeta DEMO, seguimiento del pedido y destinos después de login. 320/390/768/1440 sin overflow en las pantallas recorridas y cero errores JavaScript.

Guía de configuración, alcance, scripts de datos y archivos afectados: backend hermano docs/IMPLEMENTACION_2026-11-27.txt. Escrituras solo en base aislada, no en BDDProductos. No se sobrescribieron ZIP ni AUDITORIA_FRONTEND.md. No se declara pasarela bancaria real, envío de correos, integración con transportistas, despliegue ni auditoría WCAG completa.

## Espacio de trabajo integrado — 27 de noviembre de 2026

Se aplicó la maqueta al personal con la posición indicada expresamente por el usuario: menú a la derecha y Cerrar sesión fijo abajo a la izquierda. Administrador, gestor de pedidos e inventario usan una sola estructura a pantalla completa. Se eliminaron el encabezado comercial duplicado, el marco exterior y la segunda barra de navegación dentro de los módulos. Barra superior discreta, iconos propios SVG, tarjetas de acceso y alertas compactas conservan la identidad Urban Style. Cada rol mantiene únicamente sus módulos autorizados. El perfil laboral comparte la estructura; cliente y tienda conservan su interfaz.

Archivos: views/staff-layout.js, controllers/staff-navigation.js y assets/css/staff-layout.css nuevos; integración en controllers/navigation.js, views/workspace.js, views/business.js, controllers/auth.js, controllers/business.js, controllers/panel.js y assets/css/styles.css. El menú móvil tiene controles de apertura/cierre, Escape, foco e inert cuando está cerrado. Productos/usuarios siguen accesibles desde el menú de administrador. Sin cambios de backend ni esquema.

Comprobaciones ejecutadas: check de sintaxis/MVC/imports/recursos de 71 módulos y ocho pruebas frontend aprobadas. Edge verificó la posición geométrica de menú/contenido/salida, una sola navegación, módulos y perfiles en los tres roles, apertura y cierre móvil con botón y Escape, ausencia de overflow a 320/390/768/1440 y preservación de navegación/carrito del cliente. El recorrido integral también aprobó ajuste idempotente, entrega completa, respuesta a solicitudes, facturación/impresión, compra DEMO y login/logout. Cero errores JavaScript. Evidencias reales con datos sintéticos: .evidence/workspace/admin-desktop.png, gestor_pedidos-desktop.png, inventario-desktop.png y sus capturas mobile.

Las pruebas de API/navegador usaron PostgreSQL aislado en 55441. No se modificaron datos de BDDProductos. Los ZIP y las auditorías originales permanecen intactos. La interfaz funciona con los servidores locales actuales; no se realizó despliegue.

## Alineación con la maqueta aprobada — 27 de noviembre de 2026

Se corrigió la disposición en administrador, gestor de pedidos e inventario: barra lateral a la izquierda, contenido a la derecha y Cerrar sesión dentro de la parte inferior de la barra, debajo del perfil. Se retiró la barra de salida que ocupaba el pie del contenido. El menú desplaza sus enlaces internamente si falta altura, manteniendo perfil y salida accesibles. En móvil se abre desde la izquierda y conserva cierre mediante botón y Escape. Cliente sin cambios.

Archivos: views/staff-layout.js, controllers/staff-navigation.js, assets/css/staff-layout.css y assertions de tests/browser-staff-layout.mjs. Check de 71 módulos y ocho pruebas frontend aprobadas. Edge comprobó las posiciones, pertenencia del botón a la barra, permisos visibles, módulos y perfiles de los tres roles, cierre/apertura móvil, 320/390/768/1440 sin overflow y preservación de la interfaz del cliente; cero errores JavaScript. Capturas actualizadas en .evidence/workspace. Backend y base principal sin modificaciones.
