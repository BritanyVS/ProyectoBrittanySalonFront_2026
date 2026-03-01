'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthService, AuthError } from '@/services/auth.service';
import 'bootstrap/dist/css/bootstrap.min.css';

function getForgotErrorMessage(err: unknown): string {
  if (err instanceof AuthError) {
    switch (err.status) {
      case 404:
        return 'No existe una cuenta registrada con ese correo electronico.';
      case 429:
        return 'Demasiadas solicitudes. Espera unos minutos antes de intentar de nuevo.';
      case 503:
      case 502:
        return 'No se pudo conectar al servidor. Verifica tu conexion e intenta de nuevo.';
      default:
        return err.message || 'Ocurrio un error. Intenta de nuevo.';
    }
  }
  return err instanceof Error ? err.message : 'Ocurrio un error. Intenta de nuevo.';
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Ingresa tu correo electronico.');
      return;
    }

    setLoading(true);
    try {
      await AuthService.sendResetCode(email.trim());
      setSuccess(true);
      setTimeout(() => {
        router.push(`/reset-password?email=${encodeURIComponent(email.trim())}`);
      }, 1500);
    } catch (err: unknown) {
      setError(getForgotErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg">
      <div className="login-glass-card">
        <div className="text-center mb-4">
          <h1 className="login-title">Brittany Salon</h1>
          <p className="login-subtitle">Recuperacion de contraseña</p>
        </div>

        {error && (
          <div className="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16" className="shrink-0">
              <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
              <path d="M7.002 11a1 1 0 1 1 2 0 1 1 0 0 1-2 0zM7.1 4.995a.905.905 0 1 1 1.8 0l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 4.995z"/>
            </svg>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success d-flex align-items-center gap-2 py-2" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16" className="shrink-0">
              <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/>
            </svg>
            <span>Codigo enviado. Redirigiendo...</span>
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit}>
            <p className="text-muted mb-3" style={{ fontSize: '0.9rem' }}>
              Ingresa el correo electronico asociado a tu cuenta y te enviaremos un codigo para restablecer tu contraseña.
            </p>
            <div className="mb-4">
              <input
                type="email"
                className="form-control login-input"
                placeholder="Correo electronico"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoFocus
              />
            </div>

            <button
              type="submit"
              className="btn btn-login-modern w-100 mb-3"
              disabled={loading}
            >
              {loading ? 'Enviando codigo...' : 'Enviar codigo'}
            </button>

            <div className="text-center">
              <a
                href="/login"
                className="text-decoration-none"
                style={{ fontSize: '0.9rem', color: 'var(--primary-brown)' }}
              >
                Volver al inicio de sesion
              </a>
            </div>
          </form>
        )}

        <div className="text-center mt-4">
          <small className="text-muted">
            &copy; {new Date().getFullYear()} Brittany Salon
          </small>
        </div>
      </div>
    </div>
  );
}
