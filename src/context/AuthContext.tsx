'use client';

import { createContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { BFFLoginResponse, AuthUser } from '@/models/Auth';
import { AuthService } from '@/services/auth.service';
import { msUntilRefresh } from '@/utils/jwt';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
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

  const scheduleTokenRefresh = useCallback((accessToken: string) => {
    
    if (refreshTimerRef.current !== null) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }

    const delay = msUntilRefresh(accessToken);
    if (delay === null) return;

    refreshTimerRef.current = setTimeout(async () => {
      refreshTimerRef.current = null;
      try {
        const data = await AuthService.refreshToken();
        setToken(data.accessToken);
        localStorage.setItem('token', data.accessToken);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('auth:token-refreshed', { detail: { accessToken: data.accessToken } }),
          );
        }
        scheduleTokenRefresh(data.accessToken);
      } catch {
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
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', data.accessToken);
    scheduleTokenRefresh(data.accessToken);
  };

  const logout = async (): Promise<void> => {
    try {
      await AuthService.logout(token);
    } catch {
    } finally {
      if (refreshTimerRef.current !== null) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      setUser(null);
      setToken(null);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      router.push('/dashboard');
    }
  };

  useEffect(() => {
    const handleTokenRefreshed = (e: Event) => {
      const { accessToken } = (e as CustomEvent<{ accessToken: string }>).detail;
      setToken(accessToken);
      localStorage.setItem('token', accessToken);
      scheduleTokenRefresh(accessToken);
    };

    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    };

    window.addEventListener('auth:token-refreshed', handleTokenRefreshed);
    window.addEventListener('auth:unauthorized', handleUnauthorized);

    return () => {
      window.removeEventListener('auth:token-refreshed', handleTokenRefreshed);
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [router, scheduleTokenRefresh]);

  
  useEffect(() => {
    const restoreSession = async () => {
      const storedToken = localStorage.getItem('token');
      if (!storedToken) {
        setIsLoading(false);
        return;
      }
      try {
        const data = await AuthService.refreshToken();
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsed: AuthUser = JSON.parse(storedUser);
          setUser(parsed);
        }
        setToken(data.accessToken);
        localStorage.setItem('token', data.accessToken);
        scheduleTokenRefresh(data.accessToken);
      } catch {
        setUser(null);
        setToken(null);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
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
