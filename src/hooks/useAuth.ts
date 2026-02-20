"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Simple client-side auth guard.
 * Checks for a `user` or `authToken` in localStorage and redirects to `/login` if absent.
 */
export default function useAuthGuard(redirectTo = '/login') {
  const router = useRouter();

  useEffect(() => {
    try {
      const hasUser = typeof window !== 'undefined' && (
        !!localStorage.getItem('user') || !!localStorage.getItem('authToken')
      );
      if (!hasUser) router.push(redirectTo);
    } catch (e) {
      router.push(redirectTo);
    }
  }, [router, redirectTo]);
}
'use client';

import { useContext } from 'react';
import { AuthContext } from '@/context/AuthContext';

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}
