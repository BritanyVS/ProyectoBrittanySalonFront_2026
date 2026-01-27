'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ServiceService } from '@/services/service.service';
import { Service } from '@/models/Service';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function ServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadServices();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const loadServices = async () => {
    try {
      setLoading(true);
      const data = await ServiceService.getAllServices(true); //Solo los activos
      setServices(data);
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

  const handleEdit = (serviceId: number) => {
    router.push(`/services/update?id=${serviceId}`);
  };

  const handleDelete = async (service: Service) => {
    const confirmed = await AlertService.confirm(
      '¿Eliminar servicio?',
      `¿Estás seguro de eliminar "${service.serviceName}"? Esta acción no se puede deshacer.`,
      'Sí, eliminar',
      'Cancelar'
    );

    if (confirmed) {
      try {
        await ServiceService.deactivateService(service.serviceId!);
        await AlertService.success('¡Eliminado!', 'El servicio ha sido eliminado correctamente');
        loadServices();
      } catch (err) {
        await AlertService.error('Error', 'No se pudo eliminar el servicio');
        console.error(err);
      }
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedService(null);
  };

  // Filtrar servicios 
  const filteredServices = services.filter((service) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesName = service.serviceName.toLowerCase().includes(searchLower);
    const matchesType = service.serviceType?.toLowerCase().includes(searchLower) ?? false;
    return matchesName || matchesType;
  });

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
          <h1>Servicios Activos</h1>
          <div className="d-flex gap-2">
            <a href="/services/deactivated" className="btn btn-secondary">
              <i className="bi bi-archive me-2"></i>
              Desactivados
            </a>
            <a href="/services/create" className="btn btn-primary">
              <i className="bi bi-plus-circle me-2"></i>
              Nuevo Servicio
            </a>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {/* Filtro de búsqueda */}
        <div className="card shadow mb-4">
          <div className="card-body">
            <div className="row">
              <div className="col-12">
                <label htmlFor="searchTerm" className="form-label">
                  <i className="bi bi-search me-2"></i>
                  Buscar servicio
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="searchTerm"
                  placeholder="Buscar por nombre o tipo de servicio..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            {searchTerm && (
              <div className="mt-3">
                <small className="text-muted">
                  <i className="bi bi-info-circle me-1"></i>
                  Mostrando {filteredServices.length} de {services.length} servicios
                </small>
                <button
                  className="btn btn-sm btn-link text-decoration-none ms-3"
                  onClick={() => setSearchTerm('')}
                >
                  <i className="bi bi-x-circle me-1"></i>
                  Limpiar búsqueda
                </button>
              </div>
            )}
          </div>
        </div>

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
                    <th style={{ width: '180px' }} className="text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredServices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-5">
                        <div className="text-muted">
                          <i className="bi bi-inbox" style={{ fontSize: '3rem' }}></i>
                          <p className="mt-2">
                            {services.length === 0 
                              ? 'No hay servicios activos registrados'
                              : 'No se encontraron servicios con los filtros aplicados'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredServices.map((service, index) => (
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
                          <span className={`badge ${service.isActive ? 'bg-success' : 'bg-danger'}`}>
                            <i className={`bi ${service.isActive ? 'bi-check-circle' : 'bi-x-circle'} me-1`}></i>
                            {service.isActive ? 'Activo' : 'Inactivo'}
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
                          <div className="d-flex gap-2 justify-content-center">
                            <button
                              className="btn btn-sm btn-outline-info"
                              onClick={() => handleViewDetails(service)}
                              title="Ver detalles"
                            >
                              <i className="bi bi-eye"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-outline-warning"
                              onClick={() => handleEdit(service.serviceId!)}
                              title="Editar"
                            >
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(service)}
                              title="Eliminar"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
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
              <div className="modal-header bg-info text-white">
                <h5 className="modal-title">
                  <i className="bi bi-info-circle me-2"></i>
                  Detalles del Servicio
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
                        <span
                          className={`badge ${
                            selectedService.isActive ? 'bg-success' : 'bg-danger'
                          } fs-6`}
                        >
                          <i className="bi bi-check-circle me-1"></i>
                          {selectedService.isActive ? 'Activo' : 'Inactivo'}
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
                <button
                  type="button"
                  className="btn btn-warning text-white"
                  onClick={() => {
                    closeModal();
                    handleEdit(selectedService.serviceId!);
                  }}
                >
                  <i className="bi bi-pencil me-2"></i>
                  Editar Servicio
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

        .btn-outline-warning {
          border-color: #ffc107 !important;
          color: #ffc107 !important;
          background: white !important;
          transition: all 0.2s ease;
          border-radius: 0.25rem;
          border-width: 2px !important;
          font-weight: 500;
        }
        
        .btn-outline-warning:hover,
        .btn-outline-warning:focus {
          background: #ffc107 !important;
          color: white !important;
          border-color: #ffc107 !important;
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(255, 193, 7, 0.3);
        }

        .btn-outline-danger {
          border-color: #dc3545 !important;
          color: #dc3545 !important;
          background: white !important;
          transition: all 0.2s ease;
          border-radius: 0.25rem;
          border-width: 2px !important;
          font-weight: 500;
        }
        
        .btn-outline-danger:hover,
        .btn-outline-danger:focus {
          background: #dc3545 !important;
          color: white !important;
          border-color: #dc3545 !important;
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(220, 53, 69, 0.3);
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

