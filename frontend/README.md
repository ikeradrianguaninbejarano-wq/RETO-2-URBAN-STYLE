# Urban Style — frontend ampliado

Paneles personalizados: entrar con una cuenta de personal abre panel.html con tareas y navegación propias de administración, pedidos o inventario. Cada acceso abre directamente su módulo de negocio. Mi cuenta ofrece pedidos, facturas propias y solicitudes; el personal tiene un acceso separado a su espacio de trabajo. Facturación permite emitir un documento de pedido confirmado, consultar sus tarjetas e imprimir/guardar PDF. Detalles y pruebas en el backend hermano: server/docs/INTERFACES_ROLES_Y_FACTURACION.md.

Se conserva el diseño de la tienda y se añaden operaciones por rol, facturación académica e impresión, solicitudes y consulta de respuestas.

## Ejecutar

Abrir una terminal en `frontend`, ejecutar `npm start` y entrar a http://localhost:5500. Requiere Node.js 20.19 o superior, sin instalar dependencias del frontend. También puede utilizarse Live Server con puerto 5500. Iniciar previamente el backend en http://localhost:5050.

La URL de la API se configura en models/config.js. No contiene credenciales de PostgreSQL. No abrir los HTML con file://.

## Accesos

El inicio muestra login/registro de cliente, catálogo público y enlace de acceso al personal. Cada cuenta recibe su panel según los roles almacenados en la base. El registro público nunca crea administradores.

En panel.html se mantienen productos y usuarios de la versión anterior. El enlace Operaciones abre negocio.html, con módulos según permisos. Los clientes consultan pedidos, factura y respuestas desde Mi cuenta. Un pedido pendiente puede cancelarse desde su consulta.

Las facturas se guardan en la base, se consultan desde Facturación o desde el propio pedido del cliente. Imprimir / guardar PDF usa el diálogo del navegador. Son documentos académicos sin validez tributaria.

Las consultas del formulario Contacto llegan a la bandeja del área correspondiente. El cliente debe usar el correo de su cuenta para ver las respuestas. Las notificaciones son internas, no se simula un correo electrónico enviado.

## Arquitectura y seguridad

models consume la API y conserva estado; views genera la interfaz con valores escapados; controllers maneja eventos; assets mantiene los estilos e imágenes originales. Los permisos visuales acompañan los controles reales del backend. La compra requiere login y los errores de red, 401, 403 y conflictos se muestran con mensajes accesibles.

La bolsa conserva localStorage y la sesión usa sessionStorage, con vencimiento. Los importes finales, descuentos, stock e impuestos se validan en servidor. Los precios de catálogo recibidos de la API ya incluyen IVA, no debe sumarse nuevamente.

Se verificaron las cuatro interfaces y una vista móvil de 390 px con Chrome sin errores de JavaScript en el recorrido realizado. La guía completa y las evidencias del backend están en server/docs dentro del otro ZIP.

## Revisión de arquitectura del 26 de noviembre de 2026

Se separaron las plantillas HTML de los controladores, la conversión monetaria y CSV en un modelo de datos, y la impresión en un controlador pequeño. Pedidos, comprobantes, borradores y reintentos de operaciones se aíslan por cuenta. Una respuesta 401 atrasada no cierra otra sesión. No se cambiaron la identidad visual, las fotografías ni las reglas de inventario.

Comprobar con npm run check y npm test: 55 módulos MVC/imports/recursos y cuatro pruebas enfocadas sin nuevas dependencias. tests/browser-architecture.mjs requiere Playwright externo mediante PLAYWRIGHT_MODULE y una base local urban_backend_auth_* preparada con las tres suites del backend y ALLOW_INTEGRATION_TESTS=true. Arranca su backend de prueba en 5053; no escribe en BDDProductos. Se comprobaron cuatro roles y anchos 320/390/768/1440 sin overflow ni errores JavaScript. El informe completo está en el backend hermano, server/docs/ARQUITECTURA_Y_ADAPTACION.md.
