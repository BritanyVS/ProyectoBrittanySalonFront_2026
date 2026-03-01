

interface JwtPayload {
  exp?: number;
  sub?: string;
  [key: string]: unknown;
}


export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}


export function getTokenExpiryMs(token: string): number | null {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return null;
  return payload.exp * 1000;
}


export function isTokenExpiringSoon(token: string, thresholdMs = 60_000): boolean {
  const expiryMs = getTokenExpiryMs(token);
  if (expiryMs === null) return false;
  return Date.now() >= expiryMs - thresholdMs;
}

export function msUntilRefresh(token: string, earlyMs = 60_000): number | null {
  const expiryMs = getTokenExpiryMs(token);
  if (expiryMs === null) return null;
  const delay = expiryMs - Date.now() - earlyMs;
  return delay > 0 ? delay : null;
}
