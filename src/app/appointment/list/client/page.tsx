'use client';

import { useState, useEffect } from 'react';
import { Appointment } from '@/models/Appointment';
import { AppointmentService } from '@/services/appointment.service';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import Link from 'next/link';
import 'bootstrap/dist/css/bootstrap.min.css';
import React from 'react';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      // TODO: En producción, obtener el clientId del usuario autenticado
      const data = await AppointmentService.getAllAppointments();
      setAppointments(data);
    } catch (error) {
      AlertService.error('Error al cargar las citas');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('pendiente')) return '#ffc107';
    if (statusLower.includes('confirmada')) return '#17a2b8';
    if (statusLower.includes('completada')) return '#28a745';
    if (statusLower.includes('cancelada')) return '#dc3545';
    return '#6c757d';
  };

  const getStatusIcon = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('pendiente')) return 'bi-clock-history';
    if (statusLower.includes('confirmada')) return 'bi-check-circle';
    if (statusLower.includes('completada')) return 'bi-check-circle-fill';
    if (statusLower.includes('cancelada')) return 'bi-x-circle-fill';
    return 'bi-info-circle';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CR', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-CR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const filteredAppointments = appointments.filter(apt => {
    if (filter === 'all') return true;
    return apt.appointmentStatus.toLowerCase() === filter.toLowerCase();
  });

  if (loading) {
    return (
      <div className="container mt-5 text-center">
        <div className="spinner-border" style={{ color: '#6b4423' }} role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  return (
    <React.Fragment>
      <Navbar />
      <div className="container-fluid py-4" style={{ backgroundColor: '#f5ebe0', minHeight: '100vh' }}>
      <div className="container">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h1 style={{ color: '#2c1810', fontWeight: '300', fontSize: '2.5rem' }}>
              Mis Citas
            </h1>
            <p style={{ color: '#6b4423', marginBottom: 0 }}>
              Gestiona todas tus citas de belleza
            </p>
          </div>
          <Link 
            href="/appointment" 
            className="btn"
            style={{
              backgroundColor: '#6b4423',
              color: 'white',
              padding: '12px 24px',
              borderRadius: '10px',
              border: 'none',
              fontWeight: '500'
            }}
          >
            <i className="bi bi-plus-lg me-2"></i>
            Nueva Cita
          </Link>
        </div>

        {/* Filtros */}
        <div className="card mb-4 shadow-sm" style={{ borderRadius: '15px', border: 'none' }}>
          <div className="card-body p-3">
            <div className="d-flex gap-2 flex-wrap">
              <button
                onClick={() => setFilter('all')}
                className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={filter === 'all' ? { backgroundColor: '#6b4423', borderColor: '#6b4423' } : {}}
              >
                Todas ({appointments.length})
              </button>
              <button
                onClick={() => setFilter('pendiente')}
                className={`btn ${filter === 'pendiente' ? 'btn-warning' : 'btn-outline-secondary'}`}
              >
                Pendientes ({appointments.filter(a => a.appointmentStatus.toLowerCase().includes('pendiente')).length})
              </button>
              <button
                onClick={() => setFilter('confirmada')}
                className={`btn ${filter === 'confirmada' ? 'btn-info' : 'btn-outline-secondary'}`}
              >
                Confirmadas ({appointments.filter(a => a.appointmentStatus.toLowerCase().includes('confirmada')).length})
              </button>
              <button
                onClick={() => setFilter('completada')}
                className={`btn ${filter === 'completada' ? 'btn-success' : 'btn-outline-secondary'}`}
              >
                Completadas ({appointments.filter(a => a.appointmentStatus.toLowerCase().includes('completada')).length})
              </button>
              <button
                onClick={() => setFilter('cancelada')}
                className={`btn ${filter === 'cancelada' ? 'btn-danger' : 'btn-outline-secondary'}`}
              >
                Canceladas ({appointments.filter(a => a.appointmentStatus.toLowerCase().includes('cancelada')).length})
              </button>
            </div>
          </div>
        </div>

        {/* Lista de citas */}
        {filteredAppointments.length === 0 ? (
          <div className="card shadow-sm text-center p-5" style={{ borderRadius: '15px', border: 'none' }}>
            <i className="bi bi-calendar-x" style={{ fontSize: '4rem', color: '#6b4423' }}></i>
            <h4 className="mt-3" style={{ color: '#2c1810' }}>No hay citas {filter !== 'all' ? `con estado "${filter}"` : ''}</h4>
            <p style={{ color: '#6b4423' }}>
              {filter === 'all' 
                ? 'Comienza agendando tu primera cita de belleza'
                : 'Intenta con otro filtro para ver más citas'}
            </p>
            {filter === 'all' && (
              <Link href="/appointment" className="btn mt-3" style={{ backgroundColor: '#6b4423', color: 'white' }}>
                Agendar Cita
              </Link>
            )}
          </div>
        ) : (
          <div className="row g-4">
            {filteredAppointments.map((appointment) => (
              <div key={appointment.appointmentId} className="col-lg-6">
                <div className="card shadow-sm h-100" style={{ borderRadius: '15px', border: 'none', overflow: 'hidden' }}>
                  {/* Header del card con status */}
                  <div 
                    className="card-header d-flex justify-content-between align-items-center"
                    style={{ 
                      backgroundColor: getStatusColor(appointment.appointmentStatus),
                      color: 'white',
                      padding: '15px 20px'
                    }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <i className={`bi ${getStatusIcon(appointment.appointmentStatus)}`} style={{ fontSize: '1.3rem' }}></i>
                      <strong>{appointment.appointmentStatus}</strong>
                    </div>
                    <span style={{ fontSize: '0.9rem' }}>
                      Cita #{appointment.appointmentId}
                    </span>
                  </div>

                  <div className="card-body p-4">
                    {/* Fecha y hora */}
                    <div className="mb-3">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <i className="bi bi-calendar3" style={{ color: '#6b4423', fontSize: '1.2rem' }}></i>
                        <strong style={{ color: '#2c1810' }}>{formatDate(appointment.appointmentDate)}</strong>
                      </div>
                      <div className="d-flex align-items-center gap-3 ms-4">
                        <div>
                          <i className="bi bi-clock" style={{ color: '#6b4423' }}></i>
                          <span className="ms-2" style={{ color: '#6b4423' }}>
                            {formatTime(appointment.startTime)}
                          </span>
                        </div>
                        <span style={{ color: '#6b4423' }}>→</span>
                        <div>
                          <i className="bi bi-clock-fill" style={{ color: '#6b4423' }}></i>
                          <span className="ms-2" style={{ color: '#6b4423' }}>
                            {formatTime(appointment.endTime)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Servicios */}
                    {appointment.services && appointment.services.length > 0 && (
                      <div className="mb-3">
                        <strong style={{ color: '#2c1810', fontSize: '0.95rem' }}>
                          <i className="bi bi-scissors me-2" style={{ color: '#6b4423' }}></i>
                          Servicios:
                        </strong>
                        <ul className="list-unstyled ms-4 mt-2 mb-0">
                          {appointment.services.map((service, index) => (
                            <li key={index} style={{ color: '#6b4423', fontSize: '0.9rem' }}>
                              • {service.serviceName} - ₡{service.servicePrice.toLocaleString()}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Costo total */}
                    <div className="mt-3 pt-3" style={{ borderTop: '2px solid #e8d5c4' }}>
                      <div className="d-flex justify-content-between align-items-center">
                        <strong style={{ color: '#2c1810', fontSize: '1.1rem' }}>
                          Total:
                        </strong>
                        <strong style={{ color: '#6b4423', fontSize: '1.5rem' }}>
                          ₡{appointment.totalCost.toLocaleString()}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Footer con acciones */}
                  <div className="card-footer bg-transparent border-0 p-3">
                    <div className="d-flex gap-2 justify-content-end">
                      <button 
                        className="btn btn-sm btn-outline-secondary"
                        style={{ borderRadius: '8px' }}
                      >
                        <i className="bi bi-eye me-1"></i>
                        Ver Detalles
                      </button>
                      {appointment.appointmentStatus.toLowerCase().includes('pendiente') && (
                        <button 
                          className="btn btn-sm"
                          style={{ 
                            backgroundColor: '#dc3545',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px'
                          }}
                        >
                          <i className="bi bi-x-circle me-1"></i>
                          Cancelar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      </div>
      <Footer />
    </React.Fragment>
  );
}
