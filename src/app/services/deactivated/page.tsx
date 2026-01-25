'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ServiceService } from '@/services/service.service';
import { Service } from '@/models/Service';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function DeactivatedServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadServices();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const loadServices = async () => {
    try {
      setLoading(true);
      const data = await ServiceService.getAllServices(false); 
      const inactiveServices = data.filter(service => !service.isActive);
      setServices(inactiveServices);
    } catch (err) {
      setError('Error al cargar los servicios');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (service: Service) => {
    setSelectedService(service);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedService(null);
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container mt-5 text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="container py-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>Servicios Desactivados</h1>
          <a href="/services" className="btn btn-secondary">
            <i className="bi bi-arrow-left me-2"></i>
            Volver a Activos
          </a>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="card shadow">
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: '50px' }}>#</th>
                    <th>Nombre</th>
                    <th>Tipo</th>
                    <th style={{ width: '100px' }}>Estado</th>
                    <th style={{ width: '100px' }}>Imagen</th>
                    <th style={{ width: '80px' }} className="text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {services.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-5">
                        <div className="text-muted">
                          <i className="bi bi-check-circle" style={{ fontSize: '3rem' }}></i>
                          <p className="mt-2">No hay servicios desactivados</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    services.map((service, index) => (
                      <tr key={service.serviceId}>
                        <td className="fw-bold text-muted">{index + 1}</td>
                        <td>
                          <div className="fw-semibold">{service.serviceName}</div>
                        </td>
                        <td>
                          <span className="badge bg-secondary">
                            {service.serviceType || 'Sin tipo'}
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-danger">
                            <i className="bi bi-x-circle me-1"></i>
                            Inactivo
                          </span>
                        </td>
                        <td>
                          {service.imageUrl ? (
                            <img
                              src={service.imageUrl}
                              alt={service.serviceName}
                              className="img-thumbnail"
                              style={{ width: '60px', height: '60px', objectFit: 'cover' }}
                            />
                          ) : (
                            <div
                              className="bg-light d-flex align-items-center justify-content-center"
                              style={{ width: '60px', height: '60px', borderRadius: '4px' }}
                            >
                              <i className="bi bi-image text-muted"></i>
                            </div>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-info"
                            onClick={() => handleViewDetails(service)}
                            title="Ver detalles"
                          >
                            <i className="bi bi-eye"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {/* Modal*/}
      {showModal && selectedService && (
        <div
          className="modal fade show"
          style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={closeModal}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">
                  <i className="bi bi-info-circle me-2"></i>
                  Detalles del Servicio (Desactivado)
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={closeModal}
                ></button>
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-5">
                    {selectedService.imageUrl ? (
                      <img
                        src={selectedService.imageUrl}
                        alt={selectedService.serviceName}
                        className="img-fluid rounded shadow-sm"
                        style={{ width: '100%', height: 'auto', maxHeight: '300px', objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        className="bg-light d-flex align-items-center justify-content-center rounded"
                        style={{ height: '300px' }}
                      >
                        <i className="bi bi-image text-muted" style={{ fontSize: '4rem' }}></i>
                      </div>
                    )}
                  </div>
                  <div className="col-md-7">
                    <h4 className="mb-3">{selectedService.serviceName}</h4>
                    
                    <div className="mb-3">
                      <label className="text-muted small">DESCRIPCIÓN</label>
                      <p className="mb-0">
                        {selectedService.serviceDescription || 'Sin descripción'}
                      </p>
                    </div>

                    <div className="row mb-3">
                      <div className="col-6">
                        <label className="text-muted small">PRECIO</label>
                        <p className="mb-0 fw-bold text-success fs-5">
                          ${selectedService.price.toFixed(2)}
                        </p>
                      </div>
                      <div className="col-6">
                        <label className="text-muted small">DURACIÓN</label>
                        <p className="mb-0 fw-semibold">
                          {selectedService.durationMinutes} minutos
                        </p>
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="text-muted small">TIPO DE SERVICIO</label>
                      <p className="mb-0">
                        <span className="badge bg-secondary fs-6">
                          {selectedService.serviceType || 'Sin tipo'}
                        </span>
                      </p>
                    </div>

                    <div className="mb-3">
                      <label className="text-muted small">ESTADO</label>
                      <p className="mb-0">
                        <span className="badge bg-danger fs-6">
                          <i className="bi bi-x-circle me-1"></i>
                          Inactivo
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
      
      <style jsx>{`
        .btn-outline-info {
          border-color: #0dcaf0 !important;
          color: #0dcaf0 !important;
          background: white !important;
          transition: all 0.2s ease;
          border-radius: 0.25rem;
          border-width: 2px !important;
          font-weight: 500;
        }
        
        .btn-outline-info:hover,
        .btn-outline-info:focus {
          background: #0dcaf0 !important;
          color: white !important;
          border-color: #0dcaf0 !important;
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(13, 202, 240, 0.3);
        }

        .btn-outline-success {
          border-color: #198754 !important;
          color: #198754 !important;
          background: white !important;
          transition: all 0.2s ease;
          border-radius: 0.25rem;
          border-width: 2px !important;
          font-weight: 500;
        }
        
        .btn-outline-success:hover,
        .btn-outline-success:focus {
          background: #198754 !important;
          color: white !important;
          border-color: #198754 !important;
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(25, 135, 84, 0.3);
        }

        .table-hover tbody tr:hover {
          background-color: #f8f9fa;
          transform: translateY(-1px);
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }
      `}</style>
    </>
  );
}
