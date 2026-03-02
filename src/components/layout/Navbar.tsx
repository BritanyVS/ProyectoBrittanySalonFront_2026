'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5268';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();

  const userRole = user?.role ?? '';
  const rawImage = user?.imageUrl ?? '';
  const userImage = rawImage
    ? rawImage.startsWith('http://') || rawImage.startsWith('https://')
      ? rawImage
      : `${BACKEND_URL}${rawImage}`
    : '';

  const handleLogout = () => {
    logout();
  };

  const getAppointmentsLink = () => {
    if (userRole === 'EMPLOYEE') {
      return '/appointment/list/employee';
    } else if (userRole === 'CLIENT') {
      return '/appointment/list/client';
    }
    return '/appointment/list/employee'; 
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white shadow-sm sticky-top">
      <div className="container">
        <Link href="/dashboard" className="navbar-brand d-flex align-items-center">
          <div className="brand-logo me-2">
            <img 
              src="/logo.png" 
              alt="Brittany Salon" 
              width="50" 
              height="50"
              className="rounded-circle"
            />
          </div>
          <div>
            <span className="brand-name">Brittany</span>
            <small className="brand-subtitle d-block">SALON</small>
          </div>
        </Link>
        
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">
          {user ? (
            <>
              <ul className="navbar-nav mx-auto">
                {userRole === 'CLIENT' ? (
                
                  <>
                    <li className="nav-item">
                      <Link className="nav-link px-3" href={getAppointmentsLink()}>Citas</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link px-3" href="/my-payments">Pagos</Link>
                    </li>
                  </>
                ) : (
                  
                  <>
                    <li className="nav-item">
                      <Link className="nav-link px-3" href={getAppointmentsLink()}>Citas</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link px-3" href="/clients">Clientes</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link px-3" href="/services">Servicios</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link px-3" href="/products">Productos</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link px-3" href="/inventories">Inventario</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link px-3" href="/employees">Empleados</Link>
                    </li>
                    <li className="nav-item">
                      <a className="nav-link px-3" href="/payment">Pagos</a>
                    </li>
                    <li className="nav-item">
                      <a className="nav-link px-3" href="/dashboard/reports">Reportes</a>
                    </li>
                  </>
                )}
              </ul>
              
              <div className="d-flex align-items-center gap-2">
                {userRole === 'CLIENT' && (
                  <Link href="/appointment/create" className="btn btn-agenda-cita">Agenda tu Cita</Link>
                )}
                <Link href="/profile" className="user-icon-button" style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  border: '2px solid #6b4423'
                }}>
                  {userImage ? (
                    <img 
                      src={userImage} 
                      alt="Perfil" 
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                      }}
                    />
                  ) : (
                    <svg 
                      xmlns="http://www.w3.org/2000/svg" 
                      width="32" 
                      height="32" 
                      fill="currentColor" 
                      viewBox="0 0 16 16"
                    >
                      <path d="M11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"/>
                      <path fillRule="evenodd" d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm8-7a7 7 0 0 0-5.468 11.37C3.242 11.226 4.805 10 8 10s4.757 1.225 5.468 2.37A7 7 0 0 0 8 1z"/>
                    </svg>
                  )}
                </Link>
                <button
                  onClick={handleLogout}
                  className="btn btn-outline-secondary d-flex align-items-center gap-1"
                  title="Cerrar sesión"
                  style={{ borderRadius: '8px', fontSize: '0.875rem' }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    fill="currentColor"
                    viewBox="0 0 16 16"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0v2z"
                    />
                    <path
                      fillRule="evenodd"
                      d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708l3-3z"
                    />
                  </svg>
                  Salir
                </button>
              </div>
            </>
          ) : (
            <div className="ms-auto d-flex gap-2">
              <Link
                href="/auth/register"
                className="btn-crear-cuenta"
              >
                Crear cuenta
              </Link>
              <Link 
                href="/login" 
                className="btn btn-agenda-cita"
              >
                Iniciar sesión
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

