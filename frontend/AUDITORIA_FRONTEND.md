# AUDITORÍA FRONTEND — URBAN STYLE

Fecha: 25 de noviembre de 2026.  
Tipo: auditoría estática, no destructiva, sin modificación de código, datos, dependencias ni configuración.  
Única escritura autorizada realizada: este archivo `AUDITORIA_FRONTEND.md`.

---

## 1. Resumen ejecutivo

El frontend de Urban Style tiene una base MVC real y coherente: 12 páginas HTML, 14 modelos, 10 vistas y 23 controladores, con un único cliente HTTP (`models/api.js`), URL y timeout centralizados (`models/config.js`), vistas sin `fetch`/almacenamiento y markup concentrado en `views/`. La sintaxis de los 47 archivos JavaScript es válida y la suite local ejecutada pasó 26/26 pruebas con API simulada.

La integración de catálogo, detalle, carrito, cotizaciones, pedidos, autenticación y consulta de pedidos propios está implementada y alineada con el contrato real del backend disponible: precios en centavos con IVA incluido, ENVÍO/RETIRO desde `/cotizaciones`, `Authorization: Bearer`, roles `admin`, `gestor_pedidos`, `inventario` y `user`, y registro público restringido a cliente. El backend verifica roles y propiedad de pedidos en servidor.

Los incumplimientos de mayor impacto son funcionales y de entrega del Reto 2: **no existe CRUD de productos en el panel ni vista administrativa de todas las tablas**. Además, el tratamiento de 401 no es uniforme y borra el código de reintento del pedido; el panel confía demasiado en los roles guardados en el navegador para decidir qué mostrar; y existen varias brechas de accesibilidad que requieren corrección y validación manual.

No se observó API disponible durante la auditoría (`localhost:5050` rehusó conexión), por lo que CORS, respuestas reales y recorridos autenticados contra el backend quedan **NO VERIFICADOS**. Tampoco se ejecutó navegador: Playwright no está disponible y el script `tests/browser.mjs` escribiría capturas, lo cual está fuera de la autorización de escritura de esta auditoría.

**No se identificaron hallazgos críticos de seguridad confirmados.** Los hallazgos altos son de cumplimiento funcional y coherencia de sesión.

---

## 2. Alcance, páginas y archivos revisados; limitaciones

### 2.1 Fuentes consultadas, en orden de prioridad

1. **Prompt de auditoría del usuario**: fuente principal de decisiones de Urban Style y criterios de evaluación.
2. **`C:\Users\IKER\Downloads\MaterialDESARROLLO\FRONTEND (1).md`**: existe, pero su título es «Reto 2, Planeta Fitness». Aporta requisitos genéricos de MVC, panel, errores y accesibilidad; su contrato de API y sus datos de prueba **no corresponden** a Urban Style y no se usaron como contrato.
3. **`README.md`, `docs/REQUISITOS.md`, `docs/INTEGRACION_API.md`, `docs/PRUEBAS.md`, `docs/REVISION_Y_CAMBIOS.md`, `docs/MEJORAS_EXPERIENCIA.md`**: revisados; algunos están desactualizados frente al código actual.
4. **Backend de referencia disponible** en `C:\Users\IKER\Downloads\MaterialDESARROLLO\Urban_Style_Backend_Etapa_1\server`: usado solo para contrastar el contrato real por lectura de rutas, validadores y servicios. No se inició ni se modificó.
5. **Frontend del gimnasio** `Reto1_ChangoAriel_CaizaLenin V2`: localizado, pero usado solo como referencia secundaria; no se tomaron sus auditorías como prueba de funcionamiento.

**Fuente faltante**: no se encontró un documento independiente titulado exactamente «Reto 2 – Plataforma Full Stack MVC» para Urban Style. El único documento de Reto 2 disponible es el de Planeta Fitness indicado arriba.

### 2.2 Estado de versiones

La ruta auditada **no es un repositorio Git** (`git status` devolvió error `NO_GIT_REPO`). No fue posible revisar un diff o conjunto de cambios; el análisis se basa en el estado actual de los archivos.

### 2.3 Páginas revisadas

`index.html`, `catalogo.html`, `producto.html`, `carrito.html`, `checkout.html`, `login.html`, `cuenta.html`, `pedido.html`, `contacto.html`, `ayuda.html`, `nosotros.html`, `panel.html`. Son 12 HTML, no 9 como menciona algún documento histórico.

### 2.4 Archivos y módulos revisados

- `models/`: `api.js`, `config.js`, `catalog.js`, `cart.js`, `pricing.js`, `orders.js`, `messages.js`, `auth.js`, `users.js`, `session.js`, `storage.js`, `preferences.js`, `validation.js`, `local-code.js`.
- `views/`: `product.js`, `cart-row.js`, `cart.js`, `purchase.js`, `dialogs.js`, `states.js`, `pagination.js`, `format.js`, `auth.js`, `users.js`.
- `controllers/`: `app.js`, `common.js`, `ui.js`, `navigation.js`, `experience.js`, `dialogs.js`, `drawer.js`, `gallery.js`, `quick-view.js`, `quick-add.js`, `coupon.js`, `favorites.js`, `cart.js`, `cart-state.js`, `catalog.js`, `detail.js`, `checkout.js`, `order.js`, `contact.js`, `auth.js`, `panel.js`, `validation.js`, `local-notice.js`.
- CSS real: `assets/css/styles.css`, que importa `base.css`, `foundations.css`, `layout.css`, `components.css` y `pages.css`. No se asumió que `styles.css` contuviera todas las reglas.
- Scripts de prueba revisados antes de ejecutar: `package.json`, `tests/api.test.mjs`, `tests/auth.test.mjs`, `tests/structure.test.mjs` y `tests/browser.mjs`. No se ejecutó `tests/browser.mjs` porque escribe capturas en `docs/` y requiere Playwright, no instalado.

### 2.5 Limitaciones

- Sin API en ejecución: imposible observar CORS real, JWT real, estados de error reales o escrituras.
- Sin navegador disponible: imposible afirmar recorridos visuales, foco real, lector de pantalla u overflow dinámico.
- Sin Git: imposible revisar cambios incrementales.
- No se registraron cuentas, pedidos, roles ni pagos. No se leyó ni mostró ningún secreto o credencial.
- Las mediciones de contraste son cálculos estáticos desde tokens CSS, no mediciones con herramienta sobre el DOM renderizado.

---

## 3. Matriz de requisitos

Leyenda: **CUMPLE** = evidencia en código/pruebas ejecutadas; **PARCIAL** = implementado con lagunas; **NO CUMPLE** = función ausente o contraria; **NO VERIFICADO** = no se pudo comprobar.

| # | Requisito | Estado | Evidencia / observación |
|---|---|---|---|
| 1 | Arquitectura MVC real (`models`, `views`, `controllers`, `assets`) | PARCIAL | Estructura presente y imports válidos; desviaciones menores en `models/preferences.js` y render duplicado. Ver F-16 y F-17. |
| 2 | URL/timeout centralizados y cliente HTTP compartido | CUMPLE | `models/config.js:2-3`; único `fetch` en `models/api.js:15`; `request()` usa `async/await` y `AbortController`. |
| 3 | Catálogo y detalle desde API | CUMPLE | `models/catalog.js:27-61`; validación estricta y paginación. |
| 4 | Tarjetas reutilizables y agregar al carrito | CUMPLE | `views/product.js:21-40`, `views/cart-row.js`, `controllers/quick-add.js`. |
| 5 | Agregar, quitar y modificar cantidades | CUMPLE | `models/cart.js`, `controllers/cart.js`, `controllers/drawer.js`, `controllers/cart-state.js`. |
| 6 | Persistencia en `localStorage` | CUMPLE | `models/storage.js:2,27-49`; valida filas y conserva carrito tras login/errores. |
| 7 | Subtotal/total coherentes con backend | CUMPLE | `models/pricing.js:12-16`; `views/purchase.js:45-60`; importes de `/cotizaciones`. |
| 8 | Login obligatorio para finalizar compra, aviso accesible y retorno | CUMPLE | `controllers/checkout.js:13`; `controllers/auth.js:5-10,15`; `feedback()` en `controllers/ui.js:2-8`. |
| 9 | Carrito conservado en registro, login o errores | CUMPLE | `clearAuth()` solo toca `sessionStorage` (`models/session.js:3-5`); carrito en `localStorage`. |
| 10 | Checkout envía solo campos admitidos | CUMPLE | `models/orders.js:7,14`; `models/pricing.js:10`; validado en pruebas simuladas contra `checkExact` del backend. |
| 11 | Vaciar carrito solo tras registro exitoso | CUMPLE | `controllers/checkout.js:67-73`; comprueba que el carrito no cambió en otra pestaña. |
| 12 | Confirmación y consulta de pedidos propios | PARCIAL | Funciona (`views/purchase.js:67-82`, `controllers/order.js`), pero el código privado viaja en query string. Ver F-04. |
| 13 | Panel de productos: listar, crear, editar, eliminar vía API | NO CUMPLE | No hay modelos, vistas, controladores ni llamadas para CRUD de productos. Ver F-01. |
| 14 | Vista administrativa de todas las tablas | NO CUMPLE | No existe selector genérico ni endpoints `/admin/tablas`; el panel solo muestra usuarios/roles, pedidos e inventario. Ver F-01. |
| 15 | Acceso al panel según rol | PARCIAL | Hay gating por rol, pero `roles.some(role => role !== 'user')` admite roles desconocidos en la UI. Backend sí aplica `allowRoles('admin')`. Ver F-03. |
| 16 | Registro público exclusivamente como cliente | CUMPLE | `views/auth.js:4` no tiene selector de roles; backend crea siempre rol `user`. Prueba automatizada `tests/auth.test.mjs:22-25`. |
| 17 | Envío de `Authorization: Bearer` | CUMPLE | `models/api.js:17`; prueba `tests/auth.test.mjs:13`. |
| 18 | Expiración, logout y tratamiento de 401/403 | PARCIAL | Expiración local y 403 correctos; 401 borra claves de reintento sin redirección uniforme. Ver F-02 y F-06. |
| 19 | No confiar en roles del navegador para permisos | PARCIAL | La autorización real está en backend y se verificó por código; la UI revalida mal `/auth/me`. Ver F-03. |
| 20 | Ausencia de contraseñas o secretos persistidos | CUMPLE | No se encontró persistencia de contraseñas; DTO real de sesión del backend no incluye hash. Queda revisar manualmente cualquier cambio de DTO. |
| 21 | Escape de datos antes de renderizar | PARCIAL | `views/format.js:3` y la mayoría de vistas escapan; identificadores en `views/users.js` no. Ver F-05. |
| 22 | Redirecciones seguras tras login | CUMPLE | Lista blanca y `encodeURIComponent` en `controllers/auth.js:5-6,26`. |
| 23 | Contrato real de endpoints y campos usados | CUMPLE | Contraste con rutas y validadores del backend; `checkExact` y DTO verificados por lectura. |
| 24 | Centavos, IVA y envío sin duplicar | CUMPLE | `views/format.js:1-2` convierte centavos; `models/catalog.js:15`; `models/pricing.js:12-16`; no hay suma local de 15 %. |
| 25 | Paginación de 10 productos por página | PARCIAL | `catalogo.html` usa 10 (`controllers/catalog.js:16,60-85`); `index.html` muestra todos los productos filtrados (`visible = rows`). Ver F-12. |
| 26 | Búsqueda, filtros y ordenamiento | CUMPLE | `models/catalog.js:63-99`; `controllers/catalog.js:49-110`. |
| 27 | Estados de carga, vacío, sin stock y sin imágenes | CUMPLE | `views/states.js`, `views/product.js:22-29,64-85`, `models/catalog.js:3-9`; probado en tests simulados. |
| 28 | Errores 0/red, timeout, JSON, 400, 401, 403, 404, 409, 429, 5xx | PARCIAL | `models/api.js:23-36` los modela; 401 con efecto colateral indebido. 413/415/503 quedan con mensaje genérico. Ver F-02. |
| 29 | Reintentos y prevención de doble envío | PARCIAL | Firma y token en `models/orders.js:6-23`, guardia `busy/completed` en `checkout.js:60-82`; 401 rompe la conservación del token. Ver F-02. |
| 30 | CORS desde navegador con API disponible | NO VERIFICADO | API no responde hoy. Configuración backend permite orígenes 5500 y cabecera `Authorization` por código, pero no observado. |
| 31 | Semántica HTML5 y jerarquía | CUMPLE | Un `h1` por HTML, landmarks, skip links, `lang="es"`, tablas con `caption`/`scope` revisadas estáticamente. |
| 32 | Nombres accesibles, labels y alternativas | CUMPLE estático | No se encontraron controles sin nombre en HTML; botones de icono con `aria-label`; imágenes decorativas con `alt=""`. Requiere lector de pantalla para confirmar. |
| 33 | Foco visible y orden de foco | PARCIAL | Ver F-08 a F-10 y F-14. |
| 34 | Modales, retorno de foco y trampas de teclado | PARCIAL | `controllers/dialogs.js:7-29` implementa trap/retorno; requiere prueba real, especialmente al apilar diálogos. |
| 35 | ARIA, errores y anuncios dinámicos | PARCIAL | Regiones `role="status"` presentes; errores por campo sin `role="alert"`; contador con `aria-label` en `span`. Ver F-13. |
| 36 | Contraste WCAG 1.4.3 / 1.4.11 | PARCIAL | Texto principal cumple; bordes de controles con 1.36:1. Ver F-11. |
| 37 | Objetivos táctiles y navegación móvil | PARCIAL | Menú hamburguesa presente; tamaños pequeños requieren medición real. Ver F-15. |
| 38 | Responsive 320/390/768/escritorio | PARCIAL estático | Breakpoints 1100/760/700/600/380; sin overflow global detectado en CSS. Sin render real. |
| 39 | README con ejecución, MVC y conexión API | CUMPLE | `README.md:5-46` describe ejecución, estructura y URL. |
| 40 | Evidencia actual de catálogo, carrito, compra y panel | PARCIAL | Evidencia documentada es histórica y/o desactualizada; panel no cubre requisitos. Ver F-07. |
| 41 | Sin lógica de gimnasio, cuotas, reserva de stock ni aprobación de pago | CUMPLE | No hay llamadas a `/operaciones`; `views/purchase.js:60` declara pedido pendiente sin reserva; cupón se valida en servidor. |

---

## 4. Hallazgos ordenados por severidad

### 4.1 Críticos

No se identificaron hallazgos críticos confirmados. No se encontró exposición de secretos, aprobación de pagos en cliente, manipulación de stock en cliente ni una ruta que permita escalado de privilegios en servidor.

### 4.2 Altos

#### F-01 — Panel incompleto frente al Reto 2

- **Requisito**: panel de productos (listar, crear, editar, eliminar) y vista administrativa de todas las tablas.
- **Archivos / líneas**: `frontend/controllers/panel.js:6-47`; `frontend/models/users.js:2-11`; `frontend/views/users.js:3-12`; `frontend/panel.html:30`.
- **Evidencia**: el panel solo monta `#user-management`, `#managed-orders` y `#managed-inventory`. La búsqueda de `api.post/put/patch/delete` no encontró operaciones sobre `/productos` ni sobre `/admin/tablas`; el único HTML administrativo es `panel.html`.
- **Pasos para reproducir**: iniciar sesión con una cuenta con rol `admin`, abrir `panel.html`; no aparece ninguna pantalla de productos con alta/edición/baja lógica ni un selector de tablas.
- **Impacto**: incumple dos requisitos obligatorios del profesor. Además, el backend disponible no expone un genérico `/admin/tablas`, por lo que hay dependencia de acuerdo/implementación backend.
- **Recomendación**: crear modelos/vistas/controladores dedicados a productos y una vista genérica de tablas con metadatos, filtros, paginación y formularios; reforzar cada operación con autorización del backend, no solo ocultando botones.

#### F-02 — 401 global rompe sesión, reintento y redirección

- **Requisito**: expiración, logout, 401/403, conservación del carrito y prevención de duplicados.
- **Archivos / líneas**: `frontend/models/api.js:29`; `frontend/models/session.js:3-5`; `frontend/controllers/auth.js:7-10`; `frontend/controllers/checkout.js:77-82`; `frontend/controllers/order.js:11-15`; `frontend/controllers/auth.js:36-42`.
- **Evidencia**: cualquier 401 ejecuta `clearAuth()`, que elimina `urban-auth`, `urban-api-pending-order` y `urban-order-token`. Solo `requireSession()` y el `handleError` del panel redirigen; checkout, cuenta y consulta muestran el error y permanecen en la página.
- **Pasos para reproducir**: iniciar sesión, abrir checkout o cuenta, forzar expiración/401 en `/auth/me`, `/pedidos/mis-pedidos` o al enviar el pedido.
- **Impacto**: UI obsoleta, pérdida del código de reintento documentado en `README.md:25` y mensajes poco claros. El carrito se conserva, pero la continuidad de la compra no.
- **Recomendación**: centralizar el 401 con un evento de ventana, redirigir a `login.html?return=...` desde checkout/cuenta/pedido y borrar solo la sesión; conservar la clave de envío pendiente mientras exista incertidumbre sobre la respuesta del pedido.

### 4.3 Medios

#### F-03 — Roles del navegador revalidados de forma insuficiente

- **Requisito**: acceso por rol; no dar por protegida una operación solo por ocultar un botón.
- **Archivos / líneas**: `frontend/models/session.js:12-17`; `frontend/models/auth.js:5`; `frontend/controllers/auth.js:25-26`; `frontend/controllers/panel.js:7-9`; `frontend/views/users.js:3-4`.
- **Evidencia**: `storeAuth()` valida la lista blanca en login/registro, pero `currentUser()` devuelve `usuario` sin validación. El panel se abre con `roles.some(role => role !== 'user')`, por lo que un rol arbitrario guardado en `sessionStorage` muestra la shell del panel y dispara cargas administrativas.
- **Pasos para reproducir**: modificar en DevTools la entrada de sesión y sustituir `roles` por `["auditor"]`; recargar el panel sin verificar el token con el backend.
- **Impacto**: confusión de privilegios en la UI. **No se verificó escalado real**: el backend disponible aplica `allowRoles('admin')` a `/usuarios`, `/roles` y `/usuarios-roles`, y `allowRoles('admin','gestor_pedidos')` a `/pedidos`, por lo que las escrituras deberían devolver 403.
- **Recomendación**: validar también `/auth/me` contra la lista blanca y un mapa explícito de permisos; denegar roles desconocidos; probar 403 para cada operación del panel.

#### F-04 — Código privado de pedido en la URL

- **Requisito**: consulta segura de pedidos propios.
- **Archivos / líneas**: `frontend/views/auth.js:8`; `frontend/controllers/order.js:16-17`; `docs/INTEGRACION_API.md:23`.
- **Evidencia**: «Ver pedido» genera `pedido.html?codigo=<código>` y `order()` carga automáticamente ese parámetro. El documento afirma que los códigos no se insertan en parámetros de consulta.
- **Pasos para reproducir**: cuenta → «Ver pedido» → observar la barra de direcciones, historial y posible `Referrer`.
- **Impacto**: fuga del código por historial, enlaces compartidos o logs. El backend verifica JWT y propiedad del pedido, lo que mitiga el acceso ajeno, pero no evita la exposición.
- **Recomendación**: guardar el código en `sessionStorage`, navegar a `pedido.html` sin query y eliminar la autocarga desde URL; añadir `Referrer-Policy: no-referrer`.

#### F-05 — Escape incompleto de identificadores en vistas del panel

- **Requisito**: escape de datos de API antes de renderizar.
- **Archivos / líneas**: `frontend/views/users.js:7-8`; `frontend/controllers/panel.js:12-14`.
- **Evidencia**: se usa `e()` para nombres y descripciones, pero se interpolan directamente en atributos `value="${role.codRol}"`, `data-user-id="${user.id}"`, `data-remove-user="${row.codUsuario}"`, `data-remove-role="${row.codRol}"` e `id="role-name-${role.codRol}"`.
- **Pasos para reproducir**: simulando una respuesta de `/roles` o `/usuarios` con valores que contengan comillas, abrir el panel e inspeccionar el HTML generado.
- **Impacto**: inyección de atributos/XSS en contexto administrativo si la API o la base fueran comprometidas. Con el contrato real actual esos identificadores son enteros o códigos controlados, por lo que no se ha confirmado explotabilidad.
- **Recomendación**: escapar también todos los valores de atributos con `e()` o construir nodos con `setAttribute()`, y validar que los IDs sean enteros seguros antes de renderizar.

#### F-06 — Logout incoherente si falla la petición remota

- **Requisito**: logout y estados de sesión coherentes.
- **Archivos / líneas**: `frontend/models/auth.js:6`; `frontend/controllers/auth.js:35`.
- **Evidencia**: `logout()` limpia la sesión en `finally`, pero si `/auth/logout` falla el controlador muestra el error y no ejecuta `location.assign('index.html')`.
- **Pasos para reproducir**: bloquear o hacer fallar `/auth/logout`, pulsar «Cerrar sesión».
- **Impacto**: la sesión local desaparece, pero la navegación sigue mostrando «Mi cuenta» hasta recargar.
- **Recomendación**: tratar la revocación remota como mejor esfuerzo; tras `clearAuth()`, redirigir o actualizar la navegación siempre, informando si el servidor no pudo revocar el token.

#### F-07 — Documentación desactualizada como contrato/evidencia

- **Requisito**: documentación y entregables correspondientes al código actual.
- **Archivos / líneas**: `README.md:25,42-50`; `docs/INTEGRACION_API.md:23,26,42,50,106-121`; `docs/PRUEBAS.md:3-9`.
- **Evidencia**: el doc dice que no se usa `Authorization` cuando `models/api.js:17` lo envía; dice que el código no va en query cuando `views/auth.js:8` lo pone; afirma CORS sin exponer `X-Correlation-Id`, pero el backend real lo expone; `PRUEBAS.md` afirma 21/21 y la ejecución actual dio 26/26; `README.md:50` registra API 200 con catálogo vacío el 23/11, pero hoy la API no responde.
- **Pasos para reproducir**: comparar esas líneas con el código y ejecutar `npm test` y una petición GET a 5050.
- **Impacto**: el profesor o un mantenedor podría usar un contrato erróneo o dar por válida evidencia antigua.
- **Recomendación**: actualizar o marcar como históricos esos documentos; separar claramente contrato vigente, resultados de una fecha y pendientes.

#### F-08 — Select oculto focalizable sin indicador visible

- **Requisito / WCAG**: 2.4.7 Focus Visible.
- **Archivos / líneas**: `frontend/index.html:55`, `frontend/catalogo.html:45`, `frontend/assets/css/base.css:2` (`.sr-only`).
- **Evidencia**: `<select id="category" class="sr-only">` mantiene su posición en el orden de tabulación y mide 1×1 px; `.sr-only` no incluye `display:none` ni `tabindex="-1"`.
- **Pasos para reproducir**: recorrer el formulario de filtros con Tab; el foco puede detenerse en un control invisible.
- **Impacto**: parada de tab sin indicador visible.
- **Recomendación**: si es espejo de las pestañas, quitarlo del orden de tab con `tabindex="-1"`/`aria-hidden="true"`; si es funcional, hacerlo visible o dar indicador visible al contenedor.

#### F-09 — El enlace de salto elimina el contorno del destino

- **Requisito / WCAG**: 2.4.7 Focus Visible.
- **Archivos / líneas**: todas las HTML `:15` (`<main id="contenido" tabindex="-1">`); `frontend/assets/css/layout.css:26-28`.
- **Evidencia**: `main:focus { outline: none; }`.
- **Pasos para reproducir**: pulsar «Saltar al contenido» y observar que no hay indicador visible en `main`.
- **Impacto**: la persona puede no saber dónde quedó el foco tras el salto.
- **Recomendación**: permitir `main:focus-visible` con contorno, o mover el foco a un `h1` con indicador visible.

#### F-10 — Orden visual y orden de foco divergen en checkout móvil

- **Requisito / WCAG**: 1.3.2 / 2.4.3 Focus Order.
- **Archivos / líneas**: `frontend/assets/css/components.css:435,501-508`; `frontend/checkout.html:37-49`.
- **Evidencia**: en `@media (max-width:600px)`, `.checkout-layout aside { grid-row: 1; }` coloca el resumen antes del formulario, mientras el DOM mantiene formulario → resumen.
- **Pasos para reproducir**: abrir checkout a 390 px y recorrer con Tab.
- **Impacto**: lectura y foco no siguen el orden visual.
- **Recomendación**: no reordenar con `grid-row`, o reordenar el DOM; si se mantiene, ofrecer enlace de salto al formulario y validar con lector de pantalla.

#### F-11 — Contraste insuficiente en bordes de controles

- **Requisito / WCAG**: 1.4.11 Non-text Contrast.
- **Archivos / líneas**: `frontend/assets/css/foundations.css:25-28`; `frontend/assets/css/components.css:110-117,1093-1099`; `frontend/assets/css/pages.css:136-149`.
- **Evidencia**: `--line:#d3d4cb` sobre `--paper:#f5f4ef` = **1.36:1** calculado con la fórmula WCAG. El estado pulsado usa `--ink` (16.05:1), pero el límite de controles no seleccionados puede no percibirse.
- **Pasos para reproducir**: inspeccionar pestañas, buscador y selects en modo claro; medir con un comparador de contraste.
- **Impacto**: controles interactivos poco diferenciados.
- **Recomendación**: elevar el borde a `--muted:#65675f` (5.21:1) o `--ink`; verificar también modo claro/oscuro y estados hover/focus.

#### F-12 — Paginación de 10 no uniforme entre páginas de catálogo

- **Requisito**: catálogo con paginación prevista de 10 productos por página.
- **Archivos / líneas**: `frontend/controllers/catalog.js:16,60,74-85`.
- **Evidencia**: en `catalogo.html`, `visible = result.data` con `limit=10`; en `index.html`, `visible = rows` muestra todos los productos filtrados y oculta `#catalog-pagination`.
- **Pasos para reproducir**: cargar la API con más de 10 productos y comparar `index.html` con `catalogo.html`.
- **Impacto**: cumplimiento parcial del requisito si «catálogo» incluye la portada.
- **Recomendación**: paginar también la portada o documentar explícitamente que `index.html` es una vitrina y `catalogo.html` el catálogo paginado.

#### F-13 — Anuncios de errores y contador de bolsa mejorables

- **Requisito / WCAG**: 3.3.1 / 4.1.2 / 4.1.3.
- **Archivos / líneas**: `frontend/controllers/validation.js:6-25,36-49`; todas las HTML `:22`.
- **Evidencia**: los párrafos `.field-error` se enlazan con `aria-describedby`, pero no tienen `role="alert"`/`aria-live`; `<span id="cart-count" aria-live="polite" aria-label="unidades en la bolsa">0</span>` puede anunciar solo «0» en algunos lectores.
- **Pasos para reproducir**: dejar un campo inválido y escuchar el anuncio; cambiar la cantidad y escuchar el contador.
- **Impacto**: anuncio inconsistente de errores y estado.
- **Recomendación**: añadir `role="status"`/`role="alert"` al contenedor de error y texto oculto tipo «Unidades en la bolsa: N»; validar con lector de pantalla.

#### F-14 — Foco puede perderse al cambiar cantidades en la bolsa

- **Requisito / WCAG**: 2.4.3 Focus Order.
- **Archivos / líneas**: `frontend/controllers/cart.js:32-35,70-81`; `frontend/views/cart-row.js:9-19`; `frontend/controllers/cart-state.js:3-6`.
- **Evidencia**: los botones `+/-` no tienen `id`; `render()` captura solo `document.activeElement.id`. La restauración inmediata en `update()` ocurre antes de que termine la cotización, y el repintado final puede dejar el foco en `body`.
- **Pasos para reproducir**: en `carrito.html`, pulsar «+» o «−» con teclado y observar el elemento activo tras actualizarse el total.
- **Impacto**: el usuario debe empezar a tabular desde el inicio.
- **Recomendación**: capturar un selector estable (`data-row`/`data-step`, como hace `drawer.js:16-18,30-33`) y restaurarlo en el render final, o actualizar solo la región de importes.

#### F-15 — Objetivos táctiles pequeños sin medición real

- **Requisito / WCAG**: 2.5.8 Target Size (Minimum).
- **Archivos / líneas**: `frontend/assets/css/layout.css:166-179`; `frontend/checkout.html:45`; estilos de `.check`.
- **Evidencia**: enlaces de pie con `font-size:10-12px` y sin `min-height`; casilla de consentimiento de 18×18 px. Pueden acogerse a la excepción de espaciado o etiqueta, pero no se midió.
- **Pasos para reproducir**: medir el área clicable real a 320 px con DevTools.
- **Impacto**: dificultad de activación en pantallas táctiles.
- **Recomendación**: dar `min-height:24px` y `display:inline-flex;align-items:center` a enlaces, y ampliar el área de la casilla mediante su `label`.

### 4.4 Bajos / arquitectura y pruebas

#### F-16 — Modelo con acceso a DOM y prueba que lo exime

- **Requisito**: separación real Modelo/Vista/Controlador.
- **Archivos / líneas**: `frontend/models/preferences.js:3,12`; `tests/structure.test.mjs:52`.
- **Evidencia**: el modelo lee/escribe `document.cookie`; el test usa `document\.(?!cookie)` y permite explícitamente ese acceso.
- **Impacto**: acoplamiento al navegador y falsa sensación de independencia del modelo.
- **Recomendación**: mover cookies a `models/storage.js` o inyectar el valor; endurecer el test.

#### F-17 — Puntos ciegos de las pruebas estructurales y render indirecto

- **Requisito**: ausencia de render duplicado y separación de responsabilidades.
- **Archivos / líneas**: `frontend/controllers/app.js:25`; `frontend/controllers/common.js:24`; `frontend/controllers/cart.js:26-33`; `frontend/controllers/drawer.js:20-27`; `tests/structure.test.mjs:54-59,104-115`.
- **Evidencia**: el test no detecta `innerHTML = startupError()` porque el HTML viene de una vista; no comprueba `localStorage` en `common.js`, ni el render de `drawer`, ni los imports dinámicos de `app.js`. Los dos repintados por cotización están mitigados con `revision`, pero siguen siendo dos escrituras.
- **Impacto**: parpadeo y cobertura incompleta; no es una regresión funcional confirmada.
- **Recomendación**: actualizar solo la región de importes y ampliar las aserciones de estructura.

#### F-18 — Enlace de bolsa anuncia rol incorrecto

- **Requisito / WCAG**: 4.1.2 Name, Role, Value.
- **Archivos / líneas**: todas las HTML `:22`; `frontend/controllers/drawer.js:45-50`.
- **Evidencia**: `<a href="carrito.html" aria-haspopup="dialog" aria-controls="cart-drawer">` es interceptado con `preventDefault()` y abre un diálogo.
- **Impacto**: las ayudas técnicas anuncian «enlace» cuando la acción es abrir modal.
- **Recomendación**: usar `<button type="button">` con `<a>` como fallback progresivo, o ajustar rol/acciones anunciadas.

---

## 5. Criterios que sí cumplen, con evidencia

1. **MVC y transporte**: 14 modelos, 10 vistas y 23 controladores; único `fetch` en `models/api.js:15`; `API_BASE_URL`/timeout en `models/config.js:2-3`; imports y recursos locales resueltos por `tests/structure.test.mjs` (26/26).
2. **Sintaxis**: 47 archivos `.js` pasaron `node --check` sin errores.
3. **Catálogo y detalle API**: `models/catalog.js:27-61` consume `/productos`, valida `data`, `pagination`, variantes y stock; imagen inválida cae a `product-placeholder.svg`.
4. **Carrito**: `models/storage.js:14-49` valida filas, duplicados y límites; `controllers/checkout.js:71-73` solo vacía si el carrito no cambió en otra pestaña y la respuesta fue correcta.
5. **Dinero**: `views/format.js:1-2` formatea centavos USD; `views/purchase.js:48-58` usa importes del servidor y etiqueta IVA como informativo; no hay multiplicación local por 1,15 ni descuento fijo no validado.
6. **Pedidos**: `models/orders.js:6-23` envía solo `items`, `coupon`, datos de cliente y token de reintento; no envía precios ni totales; reutiliza el token ante respuesta perdida.
7. **Autenticación**: `controllers/auth.js:5-10,15,26` exige sesión en checkout, usa lista blanca de destinos y aviso accesible; `views/auth.js:4` separa acceso de personal y cliente y no ofrece roles en registro.
8. **Autorización real del backend**: por lectura de `routes/users.routes.js:8-20`, `routes/trade.routes.js:14-20` y `services/order.service.js:34-36`, los endpoints administrativos exigen roles y los pedidos ajenos devuelven 404.
9. **Escapes generales**: `views/format.js:3` y las pruebas `tests/structure.test.mjs:62-79` confirman que nombres, descripción, comprobantes y cupón se escapan en las vistas principales.
10. **HTML y diálogos**: 12 páginas con `lang="es"`, un `h1`, skip link, navs etiquetados, tablas con `caption`/`scope`; `controllers/dialogs.js:7-29` implementa apertura modal, trap de Tab y retorno de foco.
11. **Contraste textual**: pares calculados desde tokens: texto `#171917` sobre papel `#f5f4ef` = 16.05:1; texto sobre lima `#d2ff36` = 15.24:1; `--muted` sobre papel = 5.21:1; error `#a11b13` sobre papel = 7.11:1.
12. **Responsive estático**: `layout.css:200`, `components.css:407,435,621,645,1169`, `foundations.css:174` y `pages.css:651,748,989`; tablas con `.table-scroll{overflow-x:auto}`; imágenes con `object-fit`/`aspect-ratio`; menú móvil en `navigation.js:26`.

---

## 6. Pruebas ejecutadas y resultados por tamaño de pantalla

| Prueba | Tipo | Resultado |
|---|---|---|
| Revisión de scripts antes de ejecutar | Estático | `package.json`, `api.test.mjs`, `auth.test.mjs`, `structure.test.mjs`, `browser.mjs` leídos. No se ejecutó `browser.mjs` porque escribe capturas y requiere Playwright. |
| `node --check` en 47 JS | Estático | `JS_FILES=47`, `SYNTAX_OK`. |
| `node --test tests/*.test.mjs` | Simulado / sin escrituras en API real | 26 pruebas, 26 pass, 0 fail, 0 skip. Cubre transporte, errores, paginación, cotización, reintento, sesión, escape, carrito y estructura. |
| GET `http://localhost:5050/salud` | Observado (red) | Error de conexión: API no disponible desde este entorno. |
| GET `http://localhost:5050/api/v1/productos?page=1&limit=1` con `Origin: http://127.0.0.1:5500` | Observado (red) | Error de conexión. CORS real **no verificado**. |
| `import('playwright')` | Entorno | `PLAYWRIGHT_UNAVAILABLE`. Sin navegador headless. |
| Contraste desde tokens CSS | Estático calculado | Texto principal cumple; borde `--line` no alcanza 3:1 (F-11). |
| Cascada responsive por breakpoint | Estático | Anchos analizados: **320, 390, 768 y 1440 px**. No se encontró `min-width` global ni `overflow-x` forzado; tablas tienen scroll horizontal. No se confirma ausencia de overflow dinámico. |

### Resultado por ancho utilizado

| Ancho | Análisis estático de CSS aplicable | Observación en navegador |
|---|---|---|
| 320 px | Bloque `≤600` + ajuste `≤380`; una columna, menú móvil, diálogos/cupón adaptados. Revisar F-10/F-15. | PENDIENTE |
| 390 px | Igual que 320 sin ajuste `≤380`; una columna. | PENDIENTE |
| 768 px | Bloque `≤1100` (nav móvil, rejillas colapsadas) y `≤760` para vista compacta; no aplican `≤700/600`. | PENDIENTE |
| 1440 px | Diseño de escritorio; nav de escritorio visible. | PENDIENTE |

No se afirma cumplimiento visual ni ausencia de desbordamiento en ningún ancho sin ejecución real de navegador.

---

## 7. Pruebas pendientes, incluidas las manuales de accesibilidad

1. **API/CORS real**: iniciar backend en entorno autorizado y comprobar GET catálogo, preflight `OPTIONS` y peticiones con `Authorization` desde `http://127.0.0.1:5500` y `http://localhost:5500`. Sin escribir datos.
2. **Recorridos autenticados en entorno aislado**: login cliente, carrito persistente, checkout simulado/interceptado, confirmación y consulta; verificar 401, 403, 404, 409 y 500. No usar la base principal.
3. **Panel**: una vez implementado F-01, probar cada rol (`user`, `inventario`, `gestor_pedidos`, `admin`) y confirmar que el backend devuelve 403 donde corresponde.
4. **Navegador real**: ejecutar un script en memoria que no escriba archivos, con API interceptada, a 320/390/768/1440 px; medir `scrollWidth`, foco y errores JS.
5. **Teclado**: Tab/Shift+Tab en filtros, carrito, diálogos apilados, checkout y panel; verificar F-08, F-09, F-10 y F-14.
6. **Lector de pantalla**: anuncios de `aria-live`, errores por campo, contador de bolsa, diálogo de carrito y navegación del panel.
7. **Contraste**: medir con herramienta sobre DOM renderizado en modo claro/oscuro y forzar colores; revisar F-11 y botones lima sin borde.
8. **Objetivos táctiles**: medir áreas reales a 320 px (F-15).
9. **Imágenes de API**: probar URLs absolutas permitidas, HTTP absoluto, `javascript:` rechazado y recurso ausente con datos simulados.
10. **Concurrencia**: dos pestañas modificando carrito/cupón durante una cotización y un envío; comprobar que no se vacía un carrito cambiado.
11. **Documentación**: actualizar evidencia y contrato tras corregir F-07.

---

## 8. Plan priorizado de correcciones (sin aplicar)

1. **P0 — Cumplimiento del Reto 2**: implementar CRUD de productos y vista de todas las tablas con permisos por rol (F-01). Coordinar endpoints backend si no existen.
2. **P1 — Sesión y pedidos**: centralizar 401/expiración, conservar clave de reintento y redirección uniforme (F-02, F-06).
3. **P1 — Permisos y escape**: revalidar `/auth/me`, mapa de roles y escape de atributos del panel (F-03, F-05).
4. **P1 — Privacidad del comprobante**: quitar código de la query (F-04).
5. **P2 — Accesibilidad**: foco visible, orden visual/DOM, contraste de bordes, anuncios y foco tras cotización (F-08 a F-15).
6. **P2 — Paginación y consistencia**: uniformar 10 productos por página o documentar la vitrina (F-12).
7. **P3 — Arquitectura y documentación**: mover cookies del modelo, ampliar pruebas estructurales, actualizar README/docs (F-07, F-16, F-17, F-18).

---

## 9. Pruebas que deben repetirse después de corregir

- `node --check` sobre todos los JS y `npm test` (esperando más de 26 pruebas si se amplían los tests).
- Suite de transporte con 401/403/404/409/429/500 y expiración, verificando que el carrito y la clave de reintento se conservan según corresponda.
- Simulación de `/auth/me` con roles válidos y desconocidos; comprobación de que la UI deniega y el backend responde 403.
- Simulación de respuestas administrativas con caracteres especiales en identificadores; verificación de escape.
- Recorrido de pedido sin parámetro `codigo` en URL.
- Recorrido de navegador a 320/390/768/1440 px sin escritura de capturas, comprobando foco, `scrollWidth` y consola.
- Auditoría manual con teclado y lector de pantalla de los criterios marcados PENDIENTE.
- Medición de contraste de bordes y objetivos táctiles en claro/oscuro.
- Verificación de que las nuevas pantallas del panel consumen solo endpoints reales y no duplican render.

---

## 10. Confirmaciones finales

### Archivos citados

Se verificó la existencia de todos los archivos citados en este informe mediante lectura/glob: 12 HTML, 47 JS, 6 CSS, `package.json`, `README.md`, los documentos de `docs/`, los scripts de `tests/` y el backend de referencia. No se citó `script.js`: no existe ni es referenciado; el arranque real es `controllers/app.js` más `controllers/local-notice.js`.

### Sintaxis JavaScript

Validada: 47 archivos, sin errores (`node --check`).

### Clasificación de resultados

- **Estáticos**: arquitectura, imports, CSS, contraste calculado, regex/escape, contrato del backend por lectura.
- **Simulados**: 26 pruebas de `node --test` con `fetch` y almacenamiento simulados; ninguna escritura en API real.
- **Observados en navegador**: ninguno en esta auditoría. Las capturas y resultados de navegador en `docs/` son históricos y no se tomaron como prueba.
- **Observados en red**: intentos GET a `localhost:5050`, ambos fallidos por conexión rehusada.

### Alcance de escritura

Se confirma que **solo se escribió `frontend/AUDITORIA_FRONTEND.md`**. No se modificó HTML, CSS, JavaScript, configuración, dependencias, datos, capturas ni documentación previa. No se instalaron paquetes, no se crearon cuentas, pedidos ni roles, y no se confirmaron pagos.

