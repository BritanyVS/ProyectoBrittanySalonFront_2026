'use client';

import Link from 'next/link';

export const Navbar: React.FC = () => {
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
          <ul className="navbar-nav mx-auto">
            <li className="nav-item dropdown">
              <a 
                className="nav-link px-3 dropdown-toggle" 
                href="#" 
                id="serviciosDropdown" 
                role="button" 
                data-bs-toggle="dropdown" 
                aria-expanded="false"
              >
                Servicios
              </a>
              <ul className="dropdown-menu" aria-labelledby="serviciosDropdown">
                <li><a className="dropdown-item" href="/services">Listar Servicios</a></li>
                <li><a className="dropdown-item" href="/services/create">Registrar Servicio</a></li>
              </ul>
            </li>
            <li className="nav-item">
              <a className="nav-link px-3" href="/employees/create">Empleados</a>
            </li>
            <li className="nav-item">
              <a className="nav-link px-3" href="#clientes">Clientes</a>
            </li>
            <li className="nav-item">
              <a className="nav-link px-3" href="#pagos">Pagos</a>
            </li>
            <li className="nav-item">
              <a className="nav-link px-3" href="#inventario">Inventario</a>
            </li>
            <li className="nav-item">
              <a className="nav-link px-3" href="#contacto">Contacto</a>
            </li>
          </ul>
          
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-agenda-cita">Agenda tu Cita</button>
            <Link href="/login" className="user-icon-button">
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
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

