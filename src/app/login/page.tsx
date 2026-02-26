'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthService } from '@/services/auth.service';
import { useAuth } from '@/hooks/useAuth';
import { BFFLoginResponse } from '@/models/Auth';
import { getRoleHomePath } from '@/utils/auth';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function LoginPage() {
  const router = useRouter();
  const { login, user, token, isLoading } = useAuth();

  // Redirigir si ya hay sesión activa (evita que usuario logueado vea el login)
  useEffect(() => {
    if (!isLoading && (token || user)) {
      router.replace(getRoleHomePath(user?.role));
    }
  }, [isLoading, token, user, router]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!email || !password) {
        throw new Error('Complete todos los campos');
      }

      const response = await AuthService.login({ email, password });
      login(response);
      router.push(getRoleHomePath(response.role));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error al iniciar sesión';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg">
      <div className="login-glass-card">
        <div className="text-center mb-4">
          <h1 className="login-title">Brittany Salon</h1>
          <p className="login-subtitle">
            Bienvenido, por favor ingresa tus credenciales
          </p>
        </div>

        {error && (
          <div className="alert alert-danger py-2 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <input
              type="email"
              className="form-control login-input"
              placeholder="Correo electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>


          <div className="mb-2">
            <input
              type="password"
              className="form-control login-input"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="mb-4 text-end">
            <a href="/forgot-password" className="text-decoration-none text-primary" style={{ fontSize: '0.95em' }}>
              ¿Olvidaste tu contraseña?
            </a>
          </div>

          <button
            type="submit"
            className="btn btn-login-modern w-100"
            disabled={loading}
          >
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <div className="text-center mt-4">
          <small className="text-muted">
            © {new Date().getFullYear()} Brittany Salon
          </small>
        </div>
      </div>
    </div>
  );
}
