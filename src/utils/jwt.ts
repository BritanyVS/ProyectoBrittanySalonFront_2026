/**
 * Utilidades para inspeccionar JWT sin dependencias externas.
 * Solo se usa la parte del payload (índice 1) del token base64url.
 */

interface JwtPayload {
  exp?: number;
  sub?: string;
  [key: string]: unknown;
}

/**
 * Decodifica el payload de un JWT sin verificar la firma.
 * Devuelve null si el token no tiene formato válido.
 */
export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    // base64url → base64 estándar
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Devuelve el timestamp de expiración del token en milisegundos (epoch ms).
 * Devuelve null si el token no tiene claim `exp`.
 */
export function getTokenExpiryMs(token: string): number | null {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return null;
  return payload.exp * 1000;
}

/**
 * Devuelve true si el token expira en los próximos `thresholdMs` milisegundos.
 * Si no se puede leer la expiración devuelve false (no forzar refresh innecesario).
 */
export function isTokenExpiringSoon(token: string, thresholdMs = 60_000): boolean {
  const expiryMs = getTokenExpiryMs(token);
  if (expiryMs === null) return false;
  return Date.now() >= expiryMs - thresholdMs;
}

/**
 * Devuelve los ms que faltan para que el token expire menos el umbral dado.
 * Útil para programar un setTimeout de refresco anticipado.
 * Devuelve null si no hay claim `exp` o si ya expiró / está muy próximo.
 */
export function msUntilRefresh(token: string, earlyMs = 60_000): number | null {
  const expiryMs = getTokenExpiryMs(token);
  if (expiryMs === null) return null;
  const delay = expiryMs - Date.now() - earlyMs;
  return delay > 0 ? delay : null;
}
