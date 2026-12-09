import { API_BASE_URL, API_TIMEOUT_MS, API_INITIAL_TIMEOUT_MS } from './config';
import { authToken, clearAuth } from './session';
export class ApiError extends Error {
  constructor(status, message, detalles = [], correlationId = null) {
    super(message);
    this.name = 'ApiError';
    Object.assign(this, { status, detalles, correlationId });
  }
}
let serverResponded = false;
export async function request(
  path,
  {
    method = 'GET',
    body,
    file,
    timeout = !serverResponded && API_BASE_URL.startsWith('https:')
      ? API_INITIAL_TIMEOUT_MS
      : API_TIMEOUT_MS,
  } = {},
) {
  if (!API_BASE_URL)
    throw new ApiError(
      0,
      'Falta configurar la URL de la API publicada de Urban Style.',
    );
  const token = authToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(API_BASE_URL + path, {
      method,
      signal: controller.signal,
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(file
          ? { 'Content-Type': file.type }
          : body === undefined
            ? {}
            : { 'Content-Type': 'application/json' }),
      },
      ...(file
        ? { body: file }
        : body === undefined
          ? {}
          : { body: JSON.stringify(body) }),
    });
    serverResponded = true;
    const correlationId = response.headers.get('X-Correlation-Id');
    if (response.status === 204) return null;
    if (response.status === 401 && authToken() === token) {
      clearAuth();
    }
    let data;
    try {
      data = await response.json();
    } catch {
      if (controller.signal.aborted)
        throw new ApiError(
          0,
          'El servidor tardó demasiado. Reintenta la operación.',
        );
      throw new ApiError(
        response.ok ? 502 : response.status,
        'El servidor no devolvió una respuesta JSON válida.',
        [],
        correlationId,
      );
    }
    if (!response.ok) {
      const defaults = {
        401: 'La solicitud requiere autorización.',
        403: 'Esta operación no está permitida.',
        404: 'No se encontró el recurso.',
        409: 'La operación no se puede completar con los datos actuales.',
        429: 'Hay muchas solicitudes en este momento. Espera unos segundos y vuelve a intentarlo.',
      };
      throw new ApiError(
        response.status,
        response.status >= 500
          ? 'Ocurrió un error en el servidor. Inténtalo más tarde.'
          : data?.mensaje ||
              defaults[response.status] ||
              'No se pudo completar la operación.',
        data?.detalles || [],
        data?.correlationId || correlationId,
      );
    }
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      0,
      controller.signal.aborted
        ? 'El servidor tardó demasiado. Reintenta la operación.'
        : 'No se pudo conectar con la tienda. Comprueba que la API esté iniciada y el origen permitido por CORS.',
    );
  } finally {
    clearTimeout(timer);
  }
}
// Dos GET idénticos al mismo tiempo (misma ruta y sesión) comparten una sola petición.
const inFlight = new Map();
export function dedupedGet(path) {
  const key = authToken() + ' ' + path;
  if (!inFlight.has(key))
    inFlight.set(
      key,
      request(path).finally(() => inFlight.delete(key)),
    );
  return inFlight.get(key);
}
export const api = {
  get: (path) => dedupedGet(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  upload: (path, file) => request(path, { method: 'POST', file }),
};
