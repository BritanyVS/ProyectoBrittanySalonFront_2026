'use client';

import { useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function DashboardPage() {
  useEffect(() => {
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);



  return (
    <>
      <Navbar />

      <section className="hero-section">
        <div className="hero-overlay"></div>
        <div className="container hero-content">
          <div className="row">
            <div className="col-lg-6">
              <p className="hero-subtitle">ELEGANCIA Y ESTILO</p>
              <h1 className="hero-title">
                Tu Belleza, <span className="hero-title-accent">Nuestra Pasión</span>
              </h1>
              <p className="hero-description">
                Bienvenido a Brittany Salon, donde transformamos tu imagen con
                profesionalismo y dedicación. Descubre la mejor experiencia en
                belleza y cuidado personal.
              </p>
              <div className="d-flex gap-3 flex-wrap mt-4">
                <button className="btn-hero btn-hero-primary">Reserva Ahora</button>
                <button className="btn-hero btn-hero-secondary">Ver Servicios</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/*Seccion de la historia del salon*/}
      <section className="historia-section py-5">
        <div className="container">
          <div className="text-center mb-5">
            <div className="section-label">NUESTRA HISTORIA</div>
            <h2 className="section-title">Profesionales Dedicados a tu Belleza</h2>
            <p className="section-description mx-auto">
              En Brittany Salon nos especializamos en brindarte una experiencia única y personalizada.
              Nuestro equipo de expertos está comprometido con la excelencia en cada servicio que ofrecemos.
            </p>
          </div>
          
          <div className="row g-4">
            <div className="col-md-6">
              <div className="historia-image">
                <img 
                  src="/estilistas.jpg" 
                  alt="Profesionales" 
                  className="img-fluid rounded shadow"
                />
              </div>
            </div>
            
            <div className="col-md-6">
              <div className="historia-content">
                <div className="historia-item mb-4">
                  <h4>Estilistas Profesionales</h4>
                  <p>Diferentes Tratamientos capilares para damas</p>
                </div>
                
                <div className="historia-item mb-4">
                  <h4>Barbería para Hombres</h4>
                  <p>Servicios especializados de barbería </p>
                </div>
                
                <div className="historia-item">
                  <h4>Pestañas y Cejas</h4>
                  <p>Diseño y embellecimiento profesional para realzar tu mirada.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/*Seccion de servicios*/}
      <section id="servicios" className="servicios-section py-5">
        <div className="container">
          <div className="text-center mb-5">
            <div className="section-label">NUESTROS SERVICIOS</div>
            <h2 className="section-title">Servicios de Belleza</h2>
            <p className="section-description mx-auto">
              Descubre nuestra amplia gama de servicios diseñados para realzar tu belleza natural
            </p>
          </div>
          
          <div className="row g-4">
            {/*Lista de los servicios*/}
          </div>
        </div>
      </section>

      {/*Seccion de reseñas*/}
      <section id="clientes" className="testimonios-section py-5">
        <div className="container">
          <div className="text-center mb-5">
            <div className="section-label">Reseñas</div>
            <h2 className="section-title">Qué Piensan Nuestros Clientes</h2>
            <p className="section-description mx-auto">
              La satisfacción de nuestros clientes es nuestra mayor recompensa
            </p>
          </div>
          
          <div className="row g-4">
            {/*Lista de reseñas*/}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}