'use client';

import { useEffect, useState } from 'react';
import { ServiceService } from '@/services/service.service';
import { Service } from '@/models/Service';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      setLoading(true);
      const data = await ServiceService.getAllServices();
      setServices(data);
    } catch (err) {
      setError('Error al cargar los servicios');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (serviceId: number) => {
    if (!confirm('¿Estás seguro de desactivar este servicio?')) return;

    try {
      await ServiceService.deactivateService(serviceId);
      loadServices();
    } catch (err) {
      alert('Error al desactivar el servicio');
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="container mt-5 text-center">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  return (
    <main className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>Servicios</h1>
        <a href="/services/create" className="btn btn-primary">
          Registrar Servicio
        </a>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="table-responsive">
        <table className="table table-striped table-hover">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Precio</th>
              <th>Duración (min)</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {services.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center">
                  No hay servicios registrados
                </td>
              </tr>
            ) : (
              services.map((service) => (
                <tr key={service.serviceId}>
                  <td>{service.serviceId}</td>
                  <td>{service.serviceName}</td>
                  <td>{service.serviceDescription || '-'}</td>
                  <td>${service.price.toFixed(2)}</td>
                  <td>{service.durationMinutes}</td>
                  <td>{service.serviceType || '-'}</td>
                  <td>
                    <span
                      className={`badge ${
                        service.isActive ? 'bg-success' : 'bg-danger'
                      }`}
                    >
                      {service.isActive ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>
                    <div className="btn-group" role="group">
                      <button className="btn btn-sm btn-info">Ver</button>
                      <button className="btn btn-sm btn-warning">Editar</button>
                      {service.isActive && (
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDeactivate(service.serviceId!)}
                        >
                          Desactivar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
