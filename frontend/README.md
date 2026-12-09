# Urban Style · Frontend en Ember

Migración completa del frontend de Urban Style (HTML + JavaScript con modelos, vistas y
controladores) a **Ember 7 (Octane, componentes `.gjs`, Embroider + Vite)**. Se conservan todas las
páginas, funciones y el diseño original; **Bootstrap 5** se incorpora como capa base de estilos.

## Cómo ejecutarlo

```bash
cd frontend
npm ci          # solo la primera vez
npm start       # http://localhost:4200
```

El backend debe estar encendido (por defecto `http://localhost:5050/api/v1`). No se abre con
Live Server: Ember compila la aplicación.

| Comando         | Qué hace                                            |
| --------------- | --------------------------------------------------- |
| `npm start`     | Servidor de desarrollo                              |
| `npm run build` | Versión optimizada en `dist/`                       |
| `npm test`      | Pruebas QUnit (unitarias, integración y aceptación) |
| `npm run lint`  | ESLint, ember-template-lint, Stylelint y Prettier   |

Variables de entorno al construir: `API_URL` (URL de la API) y `ROOT_URL` (carpeta de publicación,
por ejemplo `/UrbanStyle-frontend/` en GitHub Pages).

## Funcionalidad migrada

**Tienda:** inicio, catálogo con categorías, búsqueda, filtros por talla/color/precio, orden,
favoritos y paginación; vista rápida; galería con ampliación; ficha de producto; bolsa lateral y
página de bolsa (cantidades, cambio de talla/color, deshacer, cupones, envío gratis); checkout en
tres pasos con tarjeta de prueba o transferencia; pedido con seguimiento, pago pendiente, factura,
ayuda y cancelación; Mi cuenta (pedidos, facturas, tarjetas, consultas, datos y contraseña);
nosotros, contacto y ayuda.

**Panel del personal (según el rol):** Mi espacio con pendientes, pedidos y entregas, productos,
inventario y kardex, compras y recepciones, devoluciones, facturación, solicitudes, catálogos y
proveedores, promociones, clientes y personal, reportes, auditoría y consulta de tablas.

Roles (mismos nombres que en la base de datos): `admin`, `gestor_pedidos`, `inventario`, `user`.

## Estructura del framework

```text
app/
├── router.js            mapa de rutas: tienda, cliente/* y admin/* (URL con #/)
├── routes/              cargan datos y protegen el acceso (beforeModel)
│   ├── cliente/         login, checkout, mi-cuenta, pedido
│   └── admin/           module.js (base común) + un archivo por módulo del panel
├── controllers/         parámetros de la URL (filtros, página, ?id= del registro abierto)
├── templates/           una plantilla .gjs por página
├── components/
│   ├── layout/          encabezado de la tienda, panel lateral del personal, pie, mensajes
│   ├── ui/              piezas reutilizables: tablas, paginación, formularios, insignias, iconos
│   ├── tienda/          catálogo, tarjetas, bolsa, cupón, checkout, galería, contacto
│   ├── cuenta/          login, mi cuenta, pedido, facturas, tarjetas, consultas
│   └── admin/           pedidos, productos, inventario, compras, devoluciones y formularios
├── services/            estado compartido: session, cart, favorites, shop, feedback, workspace
├── helpers/             money, format-date, state-label, badge-tone, asset, eq, list…
├── modifiers/           modal-dialog, focus-on, body-class
├── utils/               lógica sin interfaz (antes "models"): api, validación, carrito, precios…
└── styles/              bootstrap.css (capa) + urban/ (CSS y fuentes originales) + app.css
tests/                   unit/ · integration/ · acceptance/
```

Equivalencias con el proyecto anterior: `models/*.model.js` → `utils/`, `views/*.view.js` →
`components/`, `controllers/*.controller.js` → `routes/`, `controllers/` y acciones de los
componentes, páginas `.html` → `templates/`.

## Seguridad (OWASP)

| Riesgo                | Medida                                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| A01 Control de acceso | Rutas protegidas con sesión y permisos por rol; el personal solo abre sus módulos y el servidor vuelve a validar |
| A03 Inyección / XSS   | Las plantillas Glimmer escapan todo el texto; validación de formularios; CSV protegido contra fórmulas           |
| A07 Autenticación     | JWT en `sessionStorage` con caducidad; 401 cierra la sesión; contraseñas de 8 a 72 bytes                         |
| A04 Diseño seguro     | Claves de reintento para pedidos, pagos y operaciones de stock: no se duplican si se pierde la respuesta         |
| A05 Configuración     | La URL de la API se define al construir; redirecciones solo a páginas propias                                    |

## Pruebas

- **Unitarias:** validación, carrito, filtros del catálogo, roles y menú, importes, CSV, helpers y servicios.
- **Integración:** selector de talla/color y paginación del panel.
- **Aceptación:** rutas privadas redirigen al login correcto y página no encontrada.
