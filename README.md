# Urban Style — frontend (Ember.js)

Tienda de ropa urbana en línea. Este repositorio contiene el **frontend del RDA 3**, reconstruido con **Ember.js 7** (framework autorizado por el docente) y **Bootstrap 5**. Consume la API REST del repositorio del backend (Node.js, Express, Prisma y PostgreSQL).

| Entorno | Frontend | API |
|---|---|---|
| Publicado | GitHub Pages y Render (sitio estático) | Render |
| Local | `http://localhost:4200` | `http://localhost:5050/api/v1` |

El código está en [`frontend/`](frontend/README.md): ahí se explica la arquitectura, la seguridad, las pruebas y el despliegue.

## Ejecutar localmente

```powershell
cd frontend
npm ci
npm start
```

Abre `http://localhost:4200`. El backend debe estar encendido en el puerto 5050 y tener `http://localhost:4200` en `CORS_ORIGINS`.

## Publicar

- **GitHub Pages:** en el repositorio, *Settings → Pages → Source: GitHub Actions*, y en *Settings → Secrets and variables → Actions → Variables* crea `API_URL` con la URL de la API en Render (por ejemplo `https://urban-style-api.onrender.com/api/v1`). Cada `push` a `main` ejecuta ESLint, las pruebas y la publicación (`.github/workflows/deploy-pages.yml`).
- **Render:** *New → Blueprint* con este repositorio (`render.yaml`) y define `API_URL` en el servicio.
- En el backend, agrega las dos direcciones publicadas a `CORS_ORIGINS`.
