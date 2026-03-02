import { isTokenExpiringSoon } from '@/utils/jwt';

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


export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  let token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  if (token && isTokenExpiringSoon(token)) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) token = refreshed;
  }

  const headers = new Headers(init?.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const initWithAuth: RequestInit = { ...init, headers };

  const response = await fetch(input, initWithAuth);

  if (response.status !== 401) return response;

 
  const hadToken = typeof window !== 'undefined' && !!localStorage.getItem('token');
  if (!hadToken) return response;

  const newToken = await attemptTokenRefresh();

  if (!newToken) {
    dispatchUnauthorized();
    return response; 
  }

  const retryHeaders = new Headers(initWithAuth.headers);
  retryHeaders.set('Authorization', `Bearer ${newToken}`);

  const retryInit: RequestInit = { ...initWithAuth, headers: retryHeaders };
  return fetch(input, retryInit);
}
