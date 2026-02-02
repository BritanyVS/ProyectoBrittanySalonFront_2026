'use client';

import { useState, useEffect } from 'react';
import { AppointmentReadDto } from '@/models/Appointment';
import { AppointmentService } from '@/services/appointment.service';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useRouter } from 'next/navigation';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function ClientAppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentReadDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [clientId, setClientId] = useState<number | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const router = useRouter();

  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        console.log('Usuario obtenido:', user);
        if (user.id) {
          console.log('Client ID establecido:', user.id);
          setClientId(user.id);
        } else {
          console.error('No se encontró ID de cliente');
          AlertService.error('No se pudo obtener la información del cliente');
        }
      } catch (error) {
        console.error('Error al parsear usuario:', error);
        AlertService.error('Error al obtener información del usuario');
      }
    } else {
      AlertService.error('No hay sesión iniciada');
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    if (clientId) {
      loadAppointments();
    }
  }, [clientId]);

  const loadAppointments = async () => {
    if (!clientId) return;

    setLoading(true);
    try {
      const data = await AppointmentService.getAllAppointments();
      const clientAppointments = data.filter(apt => apt.clientId === clientId);
      
      setAppointments(clientAppointments as any);
    } catch (error) {
      AlertService.error('Error al cargar las citas');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (appointment: any) => {
    try {
      console.log('Obteniendo detalles completos de la cita:', appointment.appointmentId);
      const fullDetails = await AppointmentService.getAppointmentById(appointment.appointmentId);
      console.log('Detalles completos recibidos:', fullDetails);
      setSelectedAppointment(fullDetails);
      setShowDetailModal(true);
    } catch (error) {
      console.error('Error al obtener detalles:', error);
      AlertService.error('Error al cargar los detalles de la cita');
    }
  };

  const handleCancelAppointment = async (appointmentId: number) => {
    const confirmed = await AlertService.confirm(
      '¿Cancelar cita?',
      '¿Estás seguro de que deseas cancelar esta cita?',
      'Sí, cancelar',
      'No'
    );

    if (confirmed) {
      try {
        await AppointmentService.cancelAppointment(appointmentId);
        await AlertService.success('¡Cancelada!', 'La cita ha sido cancelada correctamente');
        loadAppointments();
      } catch (error) {
        await AlertService.error('Error', 'No se pudo cancelar la cita');
        console.error(error);
      }
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (dateTimeStr: string) => {
    const date = new Date(dateTimeStr);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
  };

  const getStatusBadge = (status: string) => {
    const statusMap: { [key: string]: { class: string; text: string; icon: string } } = {
      'Pendiente': { class: 'bg-warning', text: 'Pendiente', icon: 'bi-clock-history' },
      'Completada': { class: 'bg-success', text: 'Completada', icon: 'bi-check-circle-fill' },
      'Completed': { class: 'bg-success', text: 'Completada', icon: 'bi-check-circle-fill' },
      'Cancelada': { class: 'bg-danger', text: 'Cancelada', icon: 'bi-x-circle-fill' },
      'Cancelled': { class: 'bg-danger', text: 'Cancelada', icon: 'bi-x-circle-fill' },
      'Scheduled': { class: 'bg-warning', text: 'Pendiente', icon: 'bi-clock-history' },
      'Pending': { class: 'bg-warning', text: 'Pendiente', icon: 'bi-clock-history' }
    };
    return statusMap[status] || { class: 'bg-secondary', text: status, icon: 'bi-info-circle' };
  };

  const getFilteredAppointments = () => {
    return appointments.filter(apt => {
      
      const statusMatch = filterStatus === 'all' || 
        apt.appointmentStatus?.toLowerCase() === filterStatus.toLowerCase();
      
     
      const dateMatch = !filterDate || 
        new Date(apt.appointmentDate).toISOString().split('T')[0] === filterDate;
      
      return statusMatch && dateMatch;
    });
  };

  const filteredAppointments = getFilteredAppointments();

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
          <h1>
            <i className="bi bi-calendar-check me-2"></i>
            Mis Citas
          </h1>
          <a href="/appointment/create" className="btn btn-primary">
            <i className="bi bi-plus-circle me-2"></i>
            Nueva Cita
          </a>
        </div>

        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h5 className="mb-3">
              <i className="bi bi-funnel me-2"></i>Filtrar Citas
            </h5>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Estado</label>
                <select 
                  className="form-select" 
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">Todos los estados</option>
                  <option value="pendiente">Pendiente</option>
                  <option value="completada">Completada</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Fecha</label>
                <input 
                  type="date" 
                  className="form-control"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                />
              </div>
            </div>
            {(filterStatus !== 'all' || filterDate) && (
              <div className="mt-3">
                <button 
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    setFilterStatus('all');
                    setFilterDate('');
                  }}
                >
                  <i className="bi bi-x-circle me-1"></i>
                  Limpiar filtros
                </button>
                <span className="ms-3 text-muted">
                  Mostrando {filteredAppointments.length} de {appointments.length} citas
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="card shadow">
          <div className="card-body table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>Fecha</th>
                  <th>Hora Inicio</th>
                  <th>Hora Fin</th>
                  <th>Costo Total</th>
                  <th>Estado</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5 text-muted">
                      <i className="bi bi-calendar-x" style={{ fontSize: '3rem' }}></i>
                      <p className="mt-3">
                        {appointments.length === 0 
                          ? 'No tienes citas programadas'
                          : 'No se encontraron citas con los filtros seleccionados'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredAppointments.map((appointment, index) => {
                    const statusInfo = getStatusBadge(appointment.appointmentStatus);
                    const isPending = appointment.appointmentStatus === 'Pendiente' || 
                                     appointment.appointmentStatus === 'Scheduled' ||
                                     appointment.appointmentStatus === 'Pending';

                    return (
                      <tr key={appointment.appointmentId}>
                        <td className="fw-bold text-muted">{index + 1}</td>
                        <td>
                          <i className="bi bi-calendar3 me-2 text-muted"></i>
                          {formatDate(appointment.appointmentDate)}
                        </td>
                        <td>
                          <i className="bi bi-clock me-2 text-muted"></i>
                          {formatTime(appointment.startTime)}
                        </td>
                        <td>
                          <i className="bi bi-clock-fill me-2 text-muted"></i>
                          {formatTime(appointment.endTime)}
                        </td>
                        <td>
                          <strong className="text-success">
                            ₡{appointment.totalCost.toLocaleString()}
                          </strong>
                        </td>
                        <td>
                          <span className={`badge ${statusInfo.class}`}>
                            <i className={`bi ${statusInfo.icon} me-1`}></i>
                            {statusInfo.text}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex justify-content-center gap-2">
                            <button
                              className="btn btn-sm btn-outline-info"
                              onClick={() => handleViewDetails(appointment)}
                              title="Ver detalles"
                            >
                              <i className="bi bi-eye"></i>
                            </button>
                            {isPending && (
                              <>
                                <a
                                  href={`/appointment/create?edit=${appointment.appointmentId}`}
                                  className="btn btn-sm btn-outline-warning"
                                  title="Editar cita"
                                >
                                  <i className="bi bi-pencil"></i>
                                </a>
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => handleCancelAppointment(appointment.appointmentId)}
                                  title="Cancelar cita"
                                >
                                  <i className="bi bi-x-circle"></i>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {appointments.length > 0 && (
          <div className="mt-3">
            <small className="text-muted">
              <i className="bi bi-info-circle me-1"></i>
              Total de citas: <strong>{appointments.length}</strong>
            </small>
          </div>
        )}
      </main>

      {showDetailModal && selectedAppointment && (
        <div 
          className="modal show d-block" 
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => setShowDetailModal(false)}
        >
          <div 
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content" style={{ borderRadius: '20px', border: 'none' }}>
              <div 
                className="modal-header" 
                style={{ 
                  backgroundColor: '#6b4423',
                  color: 'white',
                  borderRadius: '20px 20px 0 0'
                }}
              >
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-calendar-check me-2"></i>
                  Detalles de la Cita
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => setShowDetailModal(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                {selectedAppointment.client && (
                  <div className="mb-4">
                    <div className="card" style={{ backgroundColor: '#f5ebe0', border: '2px solid #d4b5a0', borderRadius: '12px' }}>
                      <div className="card-body">
                        <h6 className="fw-bold mb-3" style={{ color: '#2c1810' }}>
                          <i className="bi bi-person-circle me-2" style={{ color: '#6b4423' }}></i>
                          Información del Cliente
                        </h6>
                        <div className="row">
                          <div className="col-md-6">
                            <p className="mb-2">
                              <i className="bi bi-person me-2 text-muted"></i>
                              <strong>Nombre:</strong> {selectedAppointment.client.fullName || selectedAppointment.client.name}
                            </p>
                          </div>
                          <div className="col-md-6">
                            <p className="mb-2">
                              <i className="bi bi-envelope me-2 text-muted"></i>
                              <strong>Email:</strong> {selectedAppointment.client.email}
                            </p>
                          </div>
                          <div className="col-md-6">
                            <p className="mb-0">
                              <i className="bi bi-telephone me-2 text-muted"></i>
                              <strong>Teléfono:</strong> {selectedAppointment.client.phone || 'No disponible'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mb-4 text-center">
                  <span className={`badge ${getStatusBadge(selectedAppointment.appointmentStatus).class} px-4 py-2`} style={{ fontSize: '1rem' }}>
                    <i className={`bi ${getStatusBadge(selectedAppointment.appointmentStatus).icon} me-2`}></i>
                    {getStatusBadge(selectedAppointment.appointmentStatus).text}
                  </span>
                </div>
                <div className="row mb-4">
                  <div className="col-md-6 mb-3">
                    <div className="card" style={{ backgroundColor: '#f8f9fa', border: 'none', borderRadius: '12px' }}>
                      <div className="card-body">
                        <h6 className="text-muted mb-2">
                          <i className="bi bi-calendar3 me-2"></i>
                          Fecha
                        </h6>
                        <p className="mb-0 fw-bold" style={{ color: '#2c1810' }}>
                          {formatDate(selectedAppointment.appointmentDate)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <div className="card" style={{ backgroundColor: '#f8f9fa', border: 'none', borderRadius: '12px' }}>
                      <div className="card-body">
                        <h6 className="text-muted mb-2">
                          <i className="bi bi-clock me-2"></i>
                          Horario
                        </h6>
                        <p className="mb-0 fw-bold" style={{ color: '#2c1810' }}>
                          {formatTime(selectedAppointment.startTime)} - {formatTime(selectedAppointment.endTime)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedAppointment.services && selectedAppointment.services.length > 0 && (
                  <div className="mb-4">
                    <h6 className="fw-bold mb-3" style={{ color: '#2c1810' }}>
                      <i className="bi bi-scissors me-2" style={{ color: '#6b4423' }}></i>
                      Servicios Contratados
                    </h6>
                    <div className="list-group">
                      {selectedAppointment.services.map((service: any, index: number) => (
                        <div 
                          key={index} 
                          className="list-group-item d-flex justify-content-between align-items-center"
                          style={{ borderRadius: '8px', marginBottom: '8px', border: '2px solid #e8d5c4' }}
                        >
                          <div>
                            <i className="bi bi-check-circle-fill me-2" style={{ color: '#28a745' }}></i>
                            <strong>{service.serviceName}</strong>
                          </div>
                          <span className="badge bg-success">₡{service.servicePrice?.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedAppointment.products && selectedAppointment.products.length > 0 && (
                  <div className="mb-4">
                    <h6 className="fw-bold mb-3" style={{ color: '#2c1810' }}>
                      <i className="bi bi-bag me-2" style={{ color: '#6b4423' }}></i>
                      Productos
                    </h6>
                    <div className="list-group">
                      {selectedAppointment.products.map((product: any, index: number) => (
                        <div 
                          key={index} 
                          className="list-group-item d-flex justify-content-between align-items-center"
                          style={{ borderRadius: '8px', marginBottom: '8px', border: '2px solid #e8d5c4' }}
                        >
                          <div>
                            <i className="bi bi-box-seam me-2" style={{ color: '#6b4423' }}></i>
                            <strong>{product.productName}</strong>
                          </div>
                          {product.price && (
                            <span className="badge bg-info">₡{product.price.toLocaleString()}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div 
                  className="card mt-4" 
                  style={{ 
                    backgroundColor: '#6b4423',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px'
                  }}
                >
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-center">
                      <h5 className="mb-0 fw-bold">
                        <i className="bi bi-cash-stack me-2"></i>
                        Costo Total:
                      </h5>
                      <h4 className="mb-0 fw-bold">₡{selectedAppointment.totalCost.toLocaleString()}</h4>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer" style={{ borderTop: '2px solid #e8d5c4' }}>
                <button 
                  type="button" 
                  className="btn"
                  onClick={() => setShowDetailModal(false)}
                  style={{ 
                    backgroundColor: '#6b4423',
                    color: 'white',
                    borderRadius: '10px',
                    fontWeight: '600',
                    border: 'none',
                    padding: '10px 24px'
                  }}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}
