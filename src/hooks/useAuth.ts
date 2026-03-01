"use client";

import { useEffect, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '@/context/AuthContext';
import { getRoleHomePath } from '@/utils/auth';


export default function useAuthGuard(redirectTo = '/login') {
  const router = useRouter();
  const context = useContext(AuthContext);

  useEffect(() => {
    if (context?.isLoading) return;

    const hasSession = !!context?.token || (
      typeof window !== 'undefined' && !!localStorage.getItem('user')
    );

    if (!hasSession) {
      router.push(redirectTo);
    }
  }, [router, redirectTo, context?.isLoading, context?.token]);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
}
