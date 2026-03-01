'use client';

import { useEffect, useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { ServiceService } from '@/services/service.service';
import { Service } from '@/models/Service';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from "next/navigation";
import useReviews from '@/hooks/useReviews';
import ReviewsForm from '@/components/reviews/ReviewsForm';
import ReviewCard from '@/components/ui/ReviewCard';

export default function DashboardPage() {
  const router = useRouter();
  const [featuredServices, setFeaturedServices] = useState<Service[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const { user } = useAuth();
  const { reviews, createReview, updateClient, deleteReview, addResponse, employeeUpdate, deleteResponse } = useReviews();

  useEffect(() => {
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
    loadFeaturedServices();
  }, []);

  const loadFeaturedServices = async () => {
    try {
      const services = await ServiceService.getFeaturedServices();
      setFeaturedServices(services);
    } catch (error) {
      console.error('Error al cargar servicios destacados:', error);
    }
  };

  useEffect(() => {
    if (featuredServices.length > 0) {
      const interval = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % featuredServices.length);
      }, 6000);

      return () => clearInterval(interval);
    }
  }, [featuredServices]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % featuredServices.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + featuredServices.length) % featuredServices.length);
  };

   const handleViewServices = () => {
    // Sin sesión (no debería pasar por ProtectedRoute, pero por seguridad)
    if (!user) {
      router.push("/services/clients");
      return;
    }

    // Cliente: vista solo lectura
    if (user.role === "CLIENT") {
      router.push("/services/clients");
      return;
    }

    // Empleado/Admin: vista administración
    router.push("/services");
  };

  const handleReserveNow = () => {
    // Si es cliente, puede reservar
    if (user?.role === "CLIENT") {
      router.push("/appointment/create");
      return;
    }

    // Sin sesión o no cliente: lo mandamos a ver servicios públicos
    router.push("/services/clients");
  };

  const handleReserveService = (serviceId: number) => {
    localStorage.setItem("preselectedService", serviceId.toString());

    // si quieres obligar que sea client:
    if (user?.role !== "CLIENT") {
      router.push("/services/clients");
      return;
    }

    router.push("/appointment/create");
  };

  return (
    <ProtectedRoute>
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
                {user?.role === "CLIENT" ? (
                  <button className="btn-hero btn-hero-primary" onClick={() => router.push("/appointment/create")}>
                    Reserva Ahora
                  </button>
                ) : (
                  <button className="btn-hero btn-hero-primary" onClick={() => router.push("/dashboard/reports")}>
                    Ver reportes
                  </button>
                )}

                <button className="btn-hero btn-hero-secondary" onClick={handleViewServices}>
                  Ver Servicios
                </button>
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
            <div className="section-label">SERVICIOS DESTACADOS</div>
            <h2 className="section-title">Nuestros Servicios Más Populares</h2>
            <p className="section-description mx-auto">
              Descubre los servicios favoritos de nuestros clientes
            </p>
          </div>
          
          {/* Carrusel de servicios destacados */}
          {featuredServices.length > 0 && (
            <div className="position-relative" style={{ maxWidth: '900px', margin: '0 auto' }}>
              {/* Botón anterior */}
              {featuredServices.length > 1 && (
                <button
                  onClick={prevSlide}
                  style={{
                    position: 'absolute',
                    left: '-60px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    backgroundColor: '#6b4423',
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 10,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#8b5a3c'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#6b4423'}
              >
                <i className="bi bi-chevron-left"></i>
              </button>
            )}

            {/* Botón siguiente */}
            {featuredServices.length > 1 && (
              <button
                onClick={nextSlide}
                style={{
                  position: 'absolute',
                  right: '-60px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  backgroundColor: '#6b4423',
                  color: 'white',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 10,
                  boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#8b5a3c'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#6b4423'}
              >
                <i className="bi bi-chevron-right"></i>
              </button>
            )}

            <div style={{ 
              overflow: 'hidden', 
              borderRadius: '20px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.15)'
            }}>
              <div 
                style={{ 
                  display: 'flex',
                  transition: 'transform 0.5s ease-in-out',
                  transform: `translateX(-${currentSlide * 100}%)`
                }}
              >
                {featuredServices.map((service) => (
                  <div 
                    key={service.serviceId}
                    style={{ 
                      minWidth: '100%',
                      padding: '0'
                    }}
                  >
                    <div className="card border-0" style={{ 
                      background: 'linear-gradient(135deg, #fff8f0 0%, #f5ebe0 100%)',
                      overflow: 'hidden'
                    }}>
                      <div className="row g-0">
                        <div className="col-md-6">
                          <img 
                            src={service.imageUrl || '/placeholder-service.jpg'}
                            alt={service.serviceName}
                            style={{
                              width: '100%',
                              height: '400px',
                              objectFit: 'cover'
                            }}
                          />
                        </div>
                        <div className="col-md-6 d-flex align-items-center">
                          <div className="card-body p-5">
                            <span 
                              className="badge mb-3" 
                              style={{ 
                                backgroundColor: '#6b4423',
                                fontSize: '0.85rem',
                                padding: '8px 16px'
                              }}
                            >
                              {service.serviceType || 'Servicio Premium'}
                            </span>
                            <h3 
                              className="card-title mb-3" 
                              style={{ 
                                color: '#2c1810',
                                fontWeight: '700',
                                fontSize: '2rem'
                              }}
                            >
                              {service.serviceName}
                            </h3>
                            <p 
                              className="card-text mb-4" 
                              style={{ 
                                color: '#6b4423',
                                fontSize: '1.1rem',
                                lineHeight: '1.6'
                              }}
                            >
                              {service.serviceDescription}
                            </p>
                            <div className="d-flex align-items-center justify-content-between mb-4">
                              <div>
                                <div className="d-flex align-items-center gap-2 mb-2">
                                  <i className="bi bi-cash-coin" style={{ color: '#6b4423', fontSize: '1.5rem' }}></i>
                                  <span style={{ 
                                    color: '#6b4423',
                                    fontSize: '1.8rem',
                                    fontWeight: '700'
                                  }}>
                                    ₡{service.price?.toLocaleString()}
                                  </span>
                                </div>
                              </div>
                              <div>
                                <div className="d-flex align-items-center gap-2">
                                  <i className="bi bi-clock" style={{ color: '#6b4423', fontSize: '1.2rem' }}></i>
                                  <span style={{ 
                                    color: '#6b4423',
                                    fontSize: '1.1rem',
                                    fontWeight: '600'
                                  }}>
                                    {service.durationMinutes} min
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Indicadores del carrusel */}
            {featuredServices.length > 1 && (
              <div className="d-flex justify-content-center gap-2 mt-4">
                {featuredServices.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToSlide(index)}
                    style={{
                      width: currentSlide === index ? '40px' : '12px',
                      height: '12px',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: currentSlide === index ? '#6b4423' : '#d4b5a0',
                      transition: 'all 0.3s ease',
                      cursor: 'pointer'
                    }}
                    aria-label={`Ir a servicio ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
          )}
        </div>
      </section>

      {/*Seccion de reseñas*/}
      <section id="clientes" className="testimonios-section" style={{ padding: '4rem 0', background: '#fff' }}>
        <div className="container">

          {/* Header */}
          <div className="text-center mb-5">
            <div className="section-label">TESTIMONIOS</div>
            <h2 className="section-title">Que Piensan Nuestros Clientes</h2>
            <p className="section-description mx-auto">
              La satisfaccion de nuestros clientes es nuestra mayor recompensa
            </p>
          </div>

          {/* Formulario solo para clientes */}
          {user?.role === 'CLIENT' && (
            <div className="row justify-content-center mb-5">
              <div className="col-12 col-md-8 col-lg-6">
                <div className="card shadow-sm border-0 p-4" style={{ borderRadius: '16px', background: '#fff8f0' }}>
                  <h4 className="mb-3" style={{ color: '#6b4423' }}>Deja tu resena</h4>
                  <ReviewsForm createReview={createReview} />
                </div>
              </div>
            </div>
          )}

          {/* Lista de reseñas para todos */}
          <div className="row g-5">
            {reviews.length === 0 && (
              <div className="col-12 text-center py-4" style={{ color: '#aaa' }}>
                <i className="bi bi-chat-left-text" style={{ fontSize: 32, display: 'block', marginBottom: 8 }}></i>
                Aun no hay resenas.
              </div>
            )}
            {reviews.map(r => (
              <div key={r.reviewId} className="col-12 col-md-6 col-lg-4" style={{ paddingTop: 24 }}>
                <ReviewCard
                  review={r}
                  currentUserId={user?.id}
                  currentUserRole={user?.role}
                  onEditComment={async (id, comment, rating) => { await updateClient(id, user!.id, { comment, rating }); }}
                  onDeleteReview={async (id) => { await deleteReview(id, user!.id); }}
                  onAddResponse={async (id, response) => { if (user?.id) await addResponse(id, { employeeId: user.id, response }); }}
                  onEditResponse={async (id, response) => { await employeeUpdate(id, { response }); }}
                  onDeleteResponse={async (id) => { await deleteResponse(id); }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </ProtectedRoute>
  );
}