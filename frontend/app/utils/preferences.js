import { session } from './session';
// Los favoritos pertenecen a una cuenta: sin sesión no se leen ni se guardan.
const favoriteKey = () =>
  session()?.user.id ? 'urban-favorites-session-v2:' + session().user.id : null;
export function readView() {
  try {
    const entry = document.cookie
      .split('; ')
      .find((part) => part.startsWith('urban-view='));
    const value = JSON.parse(
      decodeURIComponent(entry?.slice('urban-view='.length) || '{}'),
    );
    return value.mode === 'compact' ? 'compact' : 'comfortable';
  } catch {
    return 'comfortable';
  }
}
export function writeView(mode) {
  if (!['compact', 'comfortable'].includes(mode)) return false;
  try {
    const value = encodeURIComponent(
      JSON.stringify({ mode, updatedAt: new Date().toISOString() }),
    );
    document.cookie = `urban-view=${value}; Max-Age=2592000; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
    return readView() === mode;
  } catch {
    return false;
  }
}

export function favorites() {
  if (!favoriteKey()) return [];
  try {
    const value = JSON.parse(sessionStorage.getItem(favoriteKey()) || '[]');
    return Array.isArray(value) ? value.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}
export function toggleFavorite(id) {
  if (!favoriteKey())
    throw Object.assign(new Error('Inicia sesión para guardar favoritos.'), {
      status: 401,
    });
  const ids = favorites();
  const selected = ids.includes(id);
  try {
    sessionStorage.setItem(
      favoriteKey(),
      JSON.stringify(selected ? ids.filter((n) => n !== id) : [...ids, id]),
    );
  } catch {
    throw new Error('No se pudieron guardar tus favoritos en este navegador.');
  }
  return !selected;
}

export function clearFavorites(userId = session()?.user.id) {
  try {
    sessionStorage.removeItem(
      'urban-favorites-session-v2:' + (userId || 'guest'),
    );
    sessionStorage.removeItem('urban-favorites-session-v2:guest');
  } catch {
    /* Sin almacenamiento disponible: no hay favoritos que borrar. */
  }
}
