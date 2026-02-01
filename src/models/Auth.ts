export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'EMPLOYEE' | 'CLIENT';
}

export interface LoginResponse {
  token: string;
  userId: number;
  name: string;
  email: string;
  role: 'EMPLOYEE' | 'CLIENT';
}
