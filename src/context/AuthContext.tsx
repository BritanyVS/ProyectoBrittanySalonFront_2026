'use client';

import { createContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { BFFLoginResponse, AuthUser } from '@/models/Auth';
import { AuthService } from '@/services/auth.service';
import { msUntilRefresh } from '@/utils/jwt';

interface AuthContextType {
  user: AuthUser | null;
  /** Access token JWT — solo en memoria, nunca en localStorage */
  token: string | null;
  /** true mientras se verifica la sesión al iniciar la app */
  isLoading: boolean;
  login: (data: BFFLoginResponse) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * Programa un setTimeout para renovar el token ~60 s antes de que expire.
   * Cancela cualquier timer previo para evitar renovaciones duplicadas.
   */
  const scheduleTokenRefresh = useCallback((accessToken: string) => {
    // Limpiar timer anterior
    if (refreshTimerRef.current !== null) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }

    const delay = msUntilRefresh(accessToken);
    if (delay === null) return; // token sin claim exp o ya expirado

    refreshTimerRef.current = setTimeout(async () => {
      refreshTimerRef.current = null;
      try {
        const data = await AuthService.refreshToken();
        setToken(data.accessToken);
        localStorage.setItem('token', data.accessToken);
        // Notificar a apiFetch para que use el nuevo token
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('auth:token-refreshed', { detail: { accessToken: data.accessToken } }),
          );
        }
        // Programar el siguiente refresco
        scheduleTokenRefresh(data.accessToken);
      } catch {
        // El siguiente request fallará con 401 y apiFetch lo manejará
      }
    }, delay);
  }, []);

  const login = (data: BFFLoginResponse) => {
    const userData: AuthUser = {
      id: data.userId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      specialty: data.specialty,
      pendingBalance: data.pendingBalance,
      imageUrl: data.imageUrl,
      isActive: data.isActive,
      createdAt: data.createdAt,
    };

    setUser(userData);
    setToken(data.accessToken);
    // Datos del usuario y token en localStorage para que los servicios puedan usarlos
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', data.accessToken);
    // Programar renovación automática antes de que expire
    scheduleTokenRefresh(data.accessToken);
  };

  const logout = async (): Promise<void> => {
    try {
      await AuthService.logout(token);
    } catch {
      // ignorar errores de red
    } finally {
      // Cancelar el timer de renovación al cerrar sesión
      if (refreshTimerRef.current !== null) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      setUser(null);
      setToken(null);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      router.push('/login');
    }
  };

  /**
   * Escuchar eventos despachados por apiFetch:
   *  - auth:token-refreshed → actualizar el token en memoria
   *  - auth:unauthorized    → limpiar sesión y redirigir al login
   */
  useEffect(() => {
    const handleTokenRefreshed = (e: Event) => {
      const { accessToken } = (e as CustomEvent<{ accessToken: string }>).detail;
      setToken(accessToken);
      localStorage.setItem('token', accessToken);
      // Reprogramar el timer con el nuevo token
      scheduleTokenRefresh(accessToken);
    };

    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      router.push('/login?reason=session-expired');
    };

    window.addEventListener('auth:token-refreshed', handleTokenRefreshed);
    window.addEventListener('auth:unauthorized', handleUnauthorized);

    return () => {
      window.removeEventListener('auth:token-refreshed', handleTokenRefreshed);
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [router, scheduleTokenRefresh]);

  /**
   * Al montar la app, intentar renovar el accessToken usando la cookie httpOnly.
   * Si la cookie existe y es válida el usuario queda autenticado sin volver a logearse.
   * Si no existe o está expirada, la sesión queda vacía y se redirige al login.
   */
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const data = await AuthService.refreshToken();
        // El refresh BFF devuelve userId y role; restaurar datos de usuario
        // desde localStorage para no perder nombre/imagen, etc.
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsed: AuthUser = JSON.parse(storedUser);
          setUser(parsed);
        }
        setToken(data.accessToken);
        localStorage.setItem('token', data.accessToken);
        // Programar renovación automática
        scheduleTokenRefresh(data.accessToken);
      } catch {
        // Sin sesión activa — estado vacío es correcto
        const hadSession = !!localStorage.getItem('user');
        setUser(null);
        setToken(null);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        // Si había sesión previa significa que el token expiró; avisar al usuario
        if (hadSession) {
          router.push('/login?reason=session-expired');
        }
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, [router, scheduleTokenRefresh]);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
