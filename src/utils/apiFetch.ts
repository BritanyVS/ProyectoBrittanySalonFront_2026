/**
 * apiFetch — envoltorio de fetch para todas las peticiones a la API.
 *
 * Estrategia de renovación del token (doble capa):
 *
 * 1. PROACTIVA — antes de enviar la petición:
 *    Si el accessToken expira en menos de 60 s se renueva silenciosamente
 *    antes de adjuntarlo. Así la petición nunca llega al backend con un
 *    token caducado.
 *
 * 2. REACTIVA — si la respuesta es 401:
 *    Intenta renovar el token una única vez y reintenta la petición.
 *    Si el refresh también falla se despacha `auth:unauthorized` para
 *    que AuthContext limpie el estado y redirija al login.
 *
 * IMPORTANTE: auth.service.ts usa `fetch` nativo para /api/auth/*
 * y así evitar bucles infinitos de reintento.
 */

import { isTokenExpiringSoon } from '@/utils/jwt';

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
 *
 * Inyección automática del token:
 *  - Lee el accessToken de localStorage y lo agrega al header Authorization.
 *  - Antes de adjuntarlo comprueba si está a punto de expirar y lo renueva
 *    de forma proactiva para que la petición nunca salga con un token caducado.
 */
export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  // Leer token actual
  let token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  // ── Renovación PROACTIVA ─────────────────────────────────────────────────
  // Si el token existe y expira en menos de 60 s, renovar antes de enviar.
  if (token && isTokenExpiringSoon(token)) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) token = refreshed;
  }

  // Construir headers con el token (posiblemente renovado)
  const headers = new Headers(init?.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const initWithAuth: RequestInit = { ...init, headers };

  const response = await fetch(input, initWithAuth);

  // Si no es 401, devolver directamente
  if (response.status !== 401) return response;

  // ── Renovación REACTIVA ──────────────────────────────────────────────────
  // El servidor devolvió 401 (token inválido o expirado en la ventana entre
  // la comprobación proactiva y la recepción de la respuesta).
  const newToken = await attemptTokenRefresh();

  if (!newToken) {
    // Refresh fallido → sesión muerta
    dispatchUnauthorized();
    return response; // devolver la respuesta 401 original
  }

  // Reintentar con el nuevo token
  const retryHeaders = new Headers(initWithAuth.headers);
  retryHeaders.set('Authorization', `Bearer ${newToken}`);

  const retryInit: RequestInit = { ...initWithAuth, headers: retryHeaders };
  return fetch(input, retryInit);
}
