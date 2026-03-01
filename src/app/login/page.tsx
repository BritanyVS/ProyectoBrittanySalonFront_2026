'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthService, AuthError } from '@/services/auth.service';
import { useAuth } from '@/hooks/useAuth';
import { getRoleHomePath } from '@/utils/auth';
import 'bootstrap/dist/css/bootstrap.min.css';

/** Mensajes de error por código HTTP devuelto por el BFF */
function getLoginErrorMessage(err: unknown): string {
  if (err instanceof AuthError) {
    switch (err.status) {
      case 401:
        return 'Correo electrónico o contraseña incorrectos. Verifica tus datos e intenta de nuevo.';
      case 403:
        return 'Tu cuenta está desactivada. Contacta al administrador del salón.';
      case 429:
        return 'Demasiados intentos fallidos. Espera unos minutos antes de intentar de nuevo.';
      case 503:
      case 502:
        return 'No se pudo conectar al servidor. Verifica tu conexión e intenta de nuevo.';
      default:
        return err.message || 'Error al iniciar sesión. Intenta de nuevo.';
    }
  }
  return err instanceof Error ? err.message : 'Error al iniciar sesión. Intenta de nuevo.';
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
  const [warning, setWarning] = useState('');
  const [info, setInfo] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Mostrar aviso si la sesión expiró o si la contraseña fue restablecida
  useEffect(() => {
    const reason = searchParams.get('reason');
    if (reason === 'session-expired') {
      setWarning('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    } else if (reason === 'password-reset') {
      setInfo('Tu contraseña fue actualizada correctamente. Ya puedes iniciar sesión.');
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setWarning('');
    setInfo('');
    setLoading(true);

    try {
      if (!email || !password) {
        setError('Completa todos los campos antes de continuar.');
        return;
      }

      const response = await AuthService.login({ email, password });
      login(response);
      router.push(getRoleHomePath(response.role));
    } catch (err: unknown) {
      setError(getLoginErrorMessage(err));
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

        {warning && (
          <div className="alert alert-warning d-flex align-items-center gap-2 py-2" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16" className="shrink-0">
              <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>
            </svg>
            <span>{warning}</span>
          </div>
        )}

        {info && (
          <div className="alert alert-success d-flex align-items-center gap-2 py-2" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16" className="shrink-0">
              <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/>
            </svg>
            <span>{info}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16" className="shrink-0">
              <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
              <path d="M7.002 11a1 1 0 1 1 2 0 1 1 0 0 1-2 0zM7.1 4.995a.905.905 0 1 1 1.8 0l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 4.995z"/>
            </svg>
            <span>{error}</span>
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


          <div className="mb-2" style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              className="form-control login-input"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              style={{ paddingRight: '2.5rem' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                color: '#6c757d',
                display: 'flex',
                alignItems: 'center',
              }}
              tabIndex={-1}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? (
                // Ojo abierto
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              ) : (
                // Ojo cerrado
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              )}
            </button>
          </div>
          <div className="mb-4 d-flex justify-content-between">
            <a href="/auth/register" className="text-decoration-none" style={{ fontSize: '0.95em', color: 'var(--primary-brown)' }}>
              Crear cuenta
            </a>
      
            <a href="/forgot-password" className="text-decoration-none" style={{ fontSize: '0.95em', color: '#4A3D32' }}>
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

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
