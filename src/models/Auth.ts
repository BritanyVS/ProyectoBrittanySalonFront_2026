export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'EMPLOYEE' | 'CLIENT';
  specialty?: string;
  pendingBalance?: number | null;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

/** Contrato actual del backend: POST /Authentication/login */
export interface LoginResponse {
  // JWT tokens
  accessToken: string;
  refreshToken: string;
  accessTokenExpirationDate: string;
  refreshTokenExpirationDate: string;

  // Datos del usuario
  userId: number;
  name: string;
  email: string;
  phone: string;
  role: 'EMPLOYEE' | 'CLIENT';
  specialty?: string;
  pendingBalance?: number | null;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

/**
 * Lo que el BFF /api/auth/login devuelve al cliente.
 * Igual que LoginResponse pero SIN refreshToken ni refreshTokenExpirationDate
 * (esos quedan en la cookie httpOnly del servidor).
 */
export type BFFLoginResponse = Omit<
  LoginResponse,
  'refreshToken' | 'refreshTokenExpirationDate'
>;

/** POST /Authentication/refresh */
export interface RefreshTokenRequest {
  refreshToken: string;
}

/** Respuesta de POST /Authentication/refresh (backend directo) */
export interface RefreshTokenResponse {
  userId: number;
  role: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpirationDate: string;
  refreshTokenExpirationDate: string;
}

/**
 * Lo que el BFF /api/auth/refresh devuelve al cliente.
 * Sin refreshToken (queda en cookie httpOnly).
 */
export type BFFRefreshResponse = Omit<
  RefreshTokenResponse,
  'refreshToken' | 'refreshTokenExpirationDate'
>;

/** Respuesta de error estándar del backend */
export interface BackendErrorResponse {
  message: string;
  field?: string;
  errors?: string[];
}
