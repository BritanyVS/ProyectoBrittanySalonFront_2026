import { AuthUser } from '@/models/Auth';

/**
 * Devuelve la ruta de inicio correspondiente al rol del usuario.
 * Único punto de verdad para la navegación post-login.
 *
 * EMPLOYEE → panel de gestión del salón
 * CLIENT   → landing con servicios, citas y reseñas
 */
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
