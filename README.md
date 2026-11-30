# Urban Style — frontend MVC

Versión final auditada el 29/11/2026. El backend hermano incluye `server/docs/AUDITORIA_FINAL_20261129.md` con la matriz de requisitos, resultados y alcance. Se verificaron 43 estados de accesibilidad, compra por tarjeta/transferencia y factura; los únicos ajustes visuales de esta auditoría fueron tonos secundarios para contraste, conservando el diseño.

Tienda de ropa online con catálogo, bolsa, selección de talla/color, autenticación, compra académica, seguimiento y factura; paneles de administración, pedidos e inventario. Se conserva la interfaz aprobada.

En `frontend/`: `npm ci`, `npm run check`, `npm test` y `npm start`. Abrir `http://localhost:5500`. Backend local en `http://localhost:5050`; nunca conectar PostgreSQL directamente al navegador.

MVC: `models/` consume la API y gestiona estado; `views/` renderiza componentes; `controllers/` coordina eventos y flujos; `assets/` contiene estilos e imágenes. El servidor vuelve a validar la identidad, los roles y la propiedad de los datos: ocultar un botón no basta como seguridad.

CI/CD en `.github/workflows/ci-pages.yml`: npm ci, comprobación MVC, pruebas unitarias, revisión de dependencias y navegador Chromium. Para ejecutar el navegador localmente: `npx playwright install chromium` y `npm run test:browser`; en Windows se puede definir `BROWSER_CHANNEL=msedge` para usar Edge instalado.

Las pruebas de navegador utilizan una API controlada; verifican la bolsa inicial, login visible y navegación de los tres roles, sin sustituir las pruebas de autorización reales del backend. El backend tiene su propia matriz HTTP y PostgreSQL temporal.

Para Pages, configurar la variable de repositorio `URBAN_API_URL` con la URL real de la API de Render, HTTPS y terminada en `/api/v1`. `scripts/build-pages.js` genera `frontend/dist` con solo archivos estáticos y módulos de producción. Si falta la URL, la construcción falla. El job `publicar` depende de `pruebas`, se ejecuta solo en main y nunca publica desde una pull request. El backend no tiene job Pages.

Repositorio frontend: https://github.com/ikeradrianguaninbejarano-wq/RETO-2-URBAN-STYLE

Repositorio backend: https://github.com/ikeradrianguaninbejarano-wq/RETO-2-URBAN-STYLE-BACKEND

La bolsa usa sessionStorage y un respaldo localStorage asociado a esa visita. Se conserva durante recargas y acceso a la cuenta; una visita nueva empieza vacía para evitar productos heredados. La compra confirmada o el cierre de sesión vacía ambas copias. Esta preparación no afirma cumplimiento normativo definitivo de accesibilidad ni evidencia todavía una ejecución en Actions.
