// Browser storage is kept separate from DOM rendering and business rules.
export const CART_KEY = 'urban-style-cart-session-v3';
export const CART_PERSIST_KEY = 'urban-style-cart-persist-v4';
const CART_VISIT_KEY = 'urban-style-cart-visit-v1';
export const COUPON_KEY = 'urban-style-coupon-v1';
export const isLocalStorageEvent = (event) =>
  !event.storageArea || event.storageArea === localStorage;
export function readCoupon() {
  try {
    return String(JSON.parse(localStorage.getItem(COUPON_KEY))?.code || '')
      .trim()
      .toUpperCase()
      .slice(0, 30);
  } catch {
    return '';
  }
}
export function writeCoupon(code) {
  try {
    if (code)
      localStorage.setItem(
        COUPON_KEY,
        JSON.stringify({ code, updatedAt: new Date().toISOString() }),
      );
    else localStorage.removeItem(COUPON_KEY);
  } catch {
    throw new Error('No se pudo guardar el cupón en este navegador.');
  }
}
function validRows(rows) {
  if (!Array.isArray(rows) || rows.length > 40) return false;
  const seen = new Set();
  return rows.every((r) => {
    if (
      !r ||
      !Number.isInteger(r.id) ||
      typeof r.size !== 'string' ||
      typeof r.color !== 'string' ||
      r.size.length > 20 ||
      r.color.length > 50 ||
      !Number.isInteger(r.quantity) ||
      r.quantity < 1 ||
      r.quantity > 20
    )
      return false;
    const key = JSON.stringify([r.id, r.size, r.color]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export const isValidCartItems = validRows;
export function readCartState() {
  try {
    let raw = sessionStorage.getItem(CART_KEY);
    if (!raw) {
      const visit = sessionStorage.getItem(CART_VISIT_KEY);
      // Una copia persistida solo pertenece a la visita que la creó.
      if (visit) {
        const saved = JSON.parse(
          localStorage.getItem(CART_PERSIST_KEY) || 'null',
        );
        if (saved?.visit === visit) raw = JSON.stringify(saved);
      }
    }
    if (!raw) return { items: [], updatedAt: null };
    const value = JSON.parse(raw);
    // Read the previous project's array format without losing the selection.
    const items = Array.isArray(value) ? value : value?.items;
    if (!validRows(items)) throw new Error('invalid');
    return {
      items,
      updatedAt:
        typeof value.updatedAt === 'string' &&
        Number.isFinite(Date.parse(value.updatedAt))
          ? value.updatedAt
          : null,
    };
  } catch {
    return {
      items: [],
      updatedAt: null,
      warning:
        'No se pudo recuperar el carrito guardado. Puede estar dañado o el almacenamiento está bloqueado.',
    };
  }
}
export const readCart = () => readCartState().items;
export function writeCart(items) {
  if (!validRows(items))
    throw new Error('Las cantidades o variantes del carrito no son válidas.');
  try {
    const visit = sessionStorage.getItem(CART_VISIT_KEY) || crypto.randomUUID();
    const value = JSON.stringify({
      version: 3,
      visit,
      items,
      updatedAt: new Date().toISOString(),
    });
    sessionStorage.setItem(CART_VISIT_KEY, visit);
    sessionStorage.setItem(CART_KEY, value);
    // Respaldo sin datos personales; bloqueo de localStorage conserva el soporte sessionStorage.
    try {
      localStorage.setItem(CART_PERSIST_KEY, value);
    } catch {
      /* La copia de sesión sigue disponible. */
    }
  } catch {
    throw new Error(
      'El navegador no permite guardar el carrito. Habilita el almacenamiento y vuelve a intentarlo.',
    );
  }
}
export function readSession(key, fallback = null) {
  try {
    return JSON.parse(sessionStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function writeSession(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function removeSession(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* No stored draft to remove. */
  }
}
