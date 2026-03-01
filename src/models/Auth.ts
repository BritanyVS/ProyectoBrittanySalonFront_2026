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

export interface LoginResponse {
 
  accessToken: string;
  refreshToken: string;
  accessTokenExpirationDate: string;
  refreshTokenExpirationDate: string;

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


export type BFFLoginResponse = Omit<
  LoginResponse,
  'refreshToken' | 'refreshTokenExpirationDate'
>;

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  userId: number;
  role: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpirationDate: string;
  refreshTokenExpirationDate: string;
}


export type BFFRefreshResponse = Omit<
  RefreshTokenResponse,
  'refreshToken' | 'refreshTokenExpirationDate'
>;

export interface BackendErrorResponse {
  message: string;
  field?: string;
  errors?: string[];
}
