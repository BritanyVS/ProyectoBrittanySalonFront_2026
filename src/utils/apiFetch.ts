/**
 * apiFetch — envoltorio de fetch para todas las peticiones a la API.
 *
 * Comportamiento ante un 401:
 *  1. Intenta renovar el accessToken llamando al BFF /api/auth/refresh (una sola vez).
 *  2. Si el refresh tiene éxito:
 *     - Actualiza el token en localStorage.
 *     - Despacha el evento `auth:token-refreshed` para que AuthContext
 *       actualice el estado en memoria.
 *     - Reintenta la petición original con el nuevo token.
 *  3. Si el refresh falla (sesión caducada o revocada):
 *     - Limpia localStorage.
 *     - Despacha el evento `auth:unauthorized` para que AuthContext
 *       limpie el estado y redirija a /login.
 *     - Devuelve la respuesta original 401 para que el código llamante
 *       pueda manejarla si lo necesita.
 *
 * IMPORTANTE: auth.service.ts sigue usando `fetch` nativo para las rutas
 * /api/auth/* y así evitar bucles infinitos de reintento.
 */

/** Promesa compartida para evitar múltiples refreshes simultáneos */
let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async (): Promise<string | null> => {
    try {
      const res = await fetch('/api/auth/refresh', { method: 'POST' });
      if (!res.ok) return null;

      const { accessToken } = await res.json();
      if (!accessToken) return null;

      localStorage.setItem('token', accessToken);

      // Notificar al AuthContext para que actualice el token en memoria
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('auth:token-refreshed', { detail: { accessToken } }),
        );
      }

      return accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function dispatchUnauthorized(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new CustomEvent('auth:unauthorized'));
  }
}

/**
 * Sustituye a `fetch` en todos los servicios de dominio.
 * Acepta exactamente los mismos parámetros que el `fetch` nativo.
 */
export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const response = await fetch(input, init);

  // Si no es 401, devolver directamente
  if (response.status !== 401) return response;

  // Intentar renovar el token silenciosamente
  const newToken = await attemptTokenRefresh();

  if (!newToken) {
    // Refresh fallido → sesión muerta
    dispatchUnauthorized();
    return response; // devolver la respuesta 401 original
  }

  // Construir headers con el nuevo token y reintentar
  const oldHeaders = new Headers(init?.headers);
  oldHeaders.set('Authorization', `Bearer ${newToken}`);

  const retryInit: RequestInit = { ...init, headers: oldHeaders };
  return fetch(input, retryInit);
}
