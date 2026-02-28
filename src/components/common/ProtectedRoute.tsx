'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /**
   * Roles permitidos para acceder a esta ruta.
   * Si no se especifica, cualquier usuario autenticado puede acceder.
   */
  allowedRoles?: string[];
  /** Ruta a la que redirigir si no está autenticado (por defecto /login) */
  redirectTo?: string;
}

/**
 * Componente de ruta protegida.
 * - Mientras se verifica la sesión muestra un spinner de carga.
 * - Si el usuario no está autenticado redirige a `redirectTo` (/login por defecto).
 * - Si se especifican `allowedRoles` y el rol del usuario no coincide,
 *   redirige al home de su rol.
 */
export default function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace(redirectTo);
      return;
    }

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      // Redirigir al home según el rol del usuario
      router.replace(user.role === 'CLIENT' ? '/dashboard' : '/dashboard');
    }
  }, [isLoading, user, allowedRoles, redirectTo, router]);

  // Mostrando spinner mientas se carga la sesión
  if (isLoading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: '100vh' }}
      >
        <div className="spinner-border text-secondary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  // Si no hay usuario autenticado no renderizar nada (la redirección ya se lanzó)
  if (!user) return null;

  // Si el rol no está permitido no renderizar nada (la redirección ya se lanzó)
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
