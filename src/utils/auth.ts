import { AuthUser } from '@/models/Auth';

export function getRoleHomePath(role: AuthUser['role'] | string | null | undefined): string {
  switch (role) {
    case 'EMPLOYEE':
      return '/dashboard';
    case 'CLIENT':
      return '/dashboard';
    default:
      return '/login';
  }
}
