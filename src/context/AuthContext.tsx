'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { LoginResponse, AuthUser } from '@/models/Auth';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  login: (data: LoginResponse) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const login = (data: LoginResponse) => {
    console.log('=== LOGIN EN AUTHCONTEXT ===');
    console.log('Data recibida:', data);
    console.log('Token en data:', data.token);
    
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
      createdAt: data.createdAt
    };

    setUser(userData);
    setToken(data.token);

    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(userData));
    
    console.log('Token guardado en localStorage:', localStorage.getItem('token'));
    console.log('User guardado en localStorage:', localStorage.getItem('user'));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.clear();
  };

  // initialize from localStorage (client-side only)
  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      if (storedToken) setToken(storedToken);
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch (e) {
          // ignore parse error
        }
      }
    } catch (e) {
      // ignore
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
