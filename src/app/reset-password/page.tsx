'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthService, AuthError } from '@/services/auth.service';
import 'bootstrap/dist/css/bootstrap.min.css';

function getResetErrorMessage(err: unknown): string {
  if (err instanceof AuthError) {
    switch (err.status) {
      case 400:
        return 'El codigo ingresado es invalido o ya fue utilizado.';
      case 410:
        return 'El codigo ha expirado. Solicita uno nuevo.';
      case 429:
        return 'Demasiados intentos. Espera unos minutos antes de intentar de nuevo.';
      case 503:
      case 502:
        return 'No se pudo conectar al servidor. Verifica tu conexion e intenta de nuevo.';
      default:
        return err.message || 'Ocurrio un error. Intenta de nuevo.';
    }
  }
  return err instanceof Error ? err.message : 'Ocurrio un error. Intenta de nuevo.';
}

function EyeOpen() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeClosed() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function PasswordToggleButton({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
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
      aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
    >
      {visible ? <EyeOpen /> : <EyeClosed />}
    </button>
  );
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!email) {
    return (
      <div className="login-bg">
        <div className="login-glass-card text-center">
          <h1 className="login-title mb-3">Brittany Salon</h1>
          <p className="text-muted mb-4">Enlace invalido. Por favor solicita un nuevo codigo de recuperacion.</p>
          <a href="/forgot-password" className="btn btn-login-modern">
            Recuperar contraseña
          </a>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!code.trim()) {
      setError('Ingresa el codigo que recibiste por correo.');
      return;
    }
    if (!newPassword) {
      setError('Ingresa tu nueva contraseña.');
      return;
    }
    if (newPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      await AuthService.resetPassword(email, code.trim(), newPassword);
      setSuccess(true);
      setTimeout(() => {
        router.push('/login?reason=password-reset');
      }, 2000);
    } catch (err: unknown) {
      setError(getResetErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg">
      <div className="login-glass-card">
        <div className="text-center mb-4">
          <h1 className="login-title">Brittany Salon</h1>
          <p className="login-subtitle">Nueva contraseña</p>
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
            <span>Contraseña actualizada. Redirigiendo al inicio de sesion...</span>
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit}>
            <p className="text-muted mb-3" style={{ fontSize: '0.9rem' }}>
              Se envio un codigo a <strong>{email}</strong>. Ingrésalo junto a tu nueva contraseña.
            </p>

            <div className="mb-3">
              <input
                type="text"
                className="form-control login-input"
                placeholder="Codigo de verificacion"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={loading}
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={10}
                autoFocus
              />
            </div>

            <div className="mb-3" style={{ position: 'relative' }}>
              <input
                type={showNew ? 'text' : 'password'}
                className="form-control login-input"
                placeholder="Nueva contraseña"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={loading}
                style={{ paddingRight: '2.5rem' }}
                autoComplete="new-password"
              />
              <PasswordToggleButton visible={showNew} onToggle={() => setShowNew((v) => !v)} />
            </div>

            <div className="mb-4" style={{ position: 'relative' }}>
              <input
                type={showConfirm ? 'text' : 'password'}
                className="form-control login-input"
                placeholder="Confirmar nueva contraseña"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                style={{ paddingRight: '2.5rem' }}
                autoComplete="new-password"
              />
              <PasswordToggleButton visible={showConfirm} onToggle={() => setShowConfirm((v) => !v)} />
            </div>

            <button
              type="submit"
              className="btn btn-login-modern w-100 mb-3"
              disabled={loading}
            >
              {loading ? 'Actualizando...' : 'Actualizar contraseña'}
            </button>

            <div className="text-center">
              <a
                href="/forgot-password"
                className="text-decoration-none"
                style={{ fontSize: '0.9rem', color: 'var(--primary-brown)' }}
              >
                No recibi el codigo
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}
