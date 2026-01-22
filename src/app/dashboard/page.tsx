'use client';

export default function DashboardPage() {
  return (
    <>
      <header className="navbar navbar-expand-lg navbar-custom">
        <div className="container-fluid">
          <a className="navbar-brand navbar-brand-custom" href="#">
             Brittany Salon
          </a>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarNav"
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav mx-auto gap-4">
              <li className="nav-item">
                <a className="nav-link nav-link-custom" href="#">Servicios</a>
              </li>
              <li className="nav-item">
                <a className="nav-link nav-link-custom" href="/employees/create">Empleados</a>
              </li>
              <li className="nav-item">
                <a className="nav-link nav-link-custom" href="#">Pagos</a>
              </li>
              <li className="nav-item">
                <a className="nav-link nav-link-custom" href="#">Inventario</a>
              </li>
              <li className="nav-item">
                <a className="nav-link nav-link-custom" href="#">Contacto</a>
              </li>
            </ul>

            <button className="btn btn-agenda ms-lg-3">
              Agenda tu Cita
            </button>
          </div>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-overlay"></div>

        <div className="container hero-content">
          <div className="row">
            <div className="col-lg-6">
              <p className="hero-subtitle">ELEGANCIA Y ESTILO</p>

              <h1 className="hero-title">
                Tu Belleza,{' '}
                <span className="hero-title-accent">Nuestra Pasión</span>
              </h1>

              <p className="hero-description">
                Bienvenido a Brittany Salon, donde transformamos tu imagen con
                profesionalismo y dedicación. Descubre la mejor experiencia en
                belleza y cuidado personal.
              </p>

              <div className="d-flex gap-3 flex-wrap">
                <button className="btn btn-reserva">Reserva Ahora</button>
                <button className="btn btn-servicios">Ver Servicios</button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}