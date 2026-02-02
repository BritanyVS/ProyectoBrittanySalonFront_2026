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
  token: string;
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
