'use client';

import { useState, useEffect } from 'react';
import { Appointment } from '@/models/Appointment';
import { AppointmentService } from '@/services/appointment.service';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function ClientAppointmentsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');

  useEffect(() => {
    if (!user) {
      AlertService.error('Error', 'Debes estar autenticado');
      router.push('/login');
      return;
    }

    if (user.specialty) {
      AlertService.error('Acceso denegado', 'Esta página es solo para clientes');
      router.push('/dashboard');
      return;
    }

    loadAppointments();
  }, [user, router]);

  const loadAppointments = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const appointmentsData = await AppointmentService.getAppointmentsByClientId(user.id);
      
      const appointmentsWithBalance = await Promise.all(
        appointmentsData.map(async (apt) => ({
          ...apt,
          pendingBalance: await AppointmentService.getPendingBalance(apt.appointmentId!)
        }))
      );
      
      setAppointments(appointmentsWithBalance);
    } catch (error) {
      AlertService.error('Error al cargar las citas', 'No se pudieron cargar tus citas');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };



  const handleViewDetails = async (appointment: Appointment) => {
    try {
      const [fullDetails, pendingBalance] = await Promise.all([
        AppointmentService.getAppointmentById(appointment.appointmentId!),
        AppointmentService.getPendingBalance(appointment.appointmentId!)
      ]);
      setSelectedAppointment({ ...fullDetails, pendingBalance });
      setShowDetailModal(true);
    } catch (error) {
      console.error('Error al obtener detalles:', error);
      AlertService.error('Error', 'No se pudieron cargar los detalles de la cita');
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
        await AppointmentService.changeAppointmentStatus(appointmentId, 'Cancelada');
        await AlertService.success('¡Cancelada!', 'La cita ha sido cancelada correctamente');
        loadAppointments();
      } catch (error) {
        await AlertService.error('Error', 'No se pudo cancelar la cita');
        console.error(error);
      }
    }
  };

  const handleEditAppointment = (appointmentId: number) => {
    router.push(`/appointment/create?edit=${appointmentId}`);
  };

  const calculateTotalPendingBalance = (appointments: Appointment[]) => {
    return appointments.reduce((total, appointment) => {
      return total + (appointment.pendingBalance || 0);
    }, 0);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return '-';
    try {
      const date = new Date(timeString);
      if (isNaN(date.getTime())) return '-';
      return date.toLocaleTimeString('es-CR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return '-';
    }
  };

  const calculateDuration = (startTime: string, endTime: string) => {
    if (!startTime || !endTime) return '-';
    
    try {
      const startDate = new Date(startTime);
      const endDate = new Date(endTime);
      
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return '-';
      }
      
      const diffMs = endDate.getTime() - startDate.getTime();
      const durationMinutes = Math.floor(diffMs / (1000 * 60));
      
      return `${durationMinutes} minutos`;
    } catch (error) {
      return '-';
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Pendiente':
        return 'bg-warning text-dark';
      case 'Confirmada':
        return 'bg-info';
      case 'Completada con saldo pendiente':
        return 'bg-secondary';
      case 'Finalizada':
        return 'bg-success';
      case 'Cancelada':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  };

  const filteredAppointments = appointments
    .filter(apt => filterStatus === 'all' || apt.appointmentStatus === filterStatus)
    .filter(apt => {
      if (!filterDate) return true;
      const aptDate = new Date(apt.appointmentDate!).toISOString().split('T')[0];
      return aptDate === filterDate;
    })
    .sort((a, b) => {
      const dateA = new Date(a.appointmentDate!).getTime();
      const dateB = new Date(b.appointmentDate!).getTime();
      return dateB - dateA;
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
        <div className="mb-4">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h1>Mis Citas</h1>
              <p className="text-muted">
                <i className="bi bi-calendar-check me-2"></i>
                Aquí puedes ver todas tus citas y saldos pendientes
              </p>
            </div>
            <div className="text-end">
              <div className="mb-3">
                <div className="badge bg-danger fs-5 px-4 py-3 d-block mb-2">
                  <i className="bi bi-exclamation-circle me-2"></i>
                  Saldo total pendiente: ₡{calculateTotalPendingBalance(appointments).toFixed(2)}
                </div>
              </div>
              <div className="badge bg-primary fs-5 px-4 py-2">
                {filteredAppointments.length} citas
              </div>
            </div>
          </div>
        </div>

        <div className="card shadow mb-4">
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">
                  <i className="bi bi-funnel me-2"></i>
                  Filtrar por estado
                </label>
                <select
                  className="form-select"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <option value="all">Todas las citas</option>
                  <option value="Pendiente">Pendiente</option>
                  <option value="Confirmada">Confirmada</option>
                  <option value="Completada con saldo pendiente">Saldo pendiente</option>
                  <option value="Finalizada">Finalizada</option>
                  <option value="Cancelada">Cancelada</option>
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label">
                  <i className="bi bi-calendar me-2"></i>
                  Filtrar por fecha
                </label>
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
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => {
                    setFilterStatus('all');
                    setFilterDate('');
                  }}
                >
                  <i className="bi bi-x-circle me-2"></i>
                  Limpiar filtros
                </button>
                <small className="text-muted ms-3">
                  Mostrando {filteredAppointments.length} citas
                </small>
              </div>
            )}
          </div>
        </div>

        <div className="card shadow">
          <div className="card-body">
            {filteredAppointments.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <i className="bi bi-calendar-x fs-1 d-block mb-3"></i>
                <p>No se encontraron citas</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Fecha</th>
                      <th>Duración</th>
                      <th>Estado</th>
                      <th>Saldo pendiente</th>
                      <th>Costo total</th>
                      <th className="text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.map((appointment, index) => (
                      <tr key={appointment.appointmentId}>
                        <td className="fw-bold text-muted">{index + 1}</td>
                        <td>
                          <i className="bi bi-calendar3 me-2"></i>
                          {formatDate(appointment.appointmentDate!)}
                        </td>
                        <td>
                          <i className="bi bi-hourglass-split me-2"></i>
                          {calculateDuration(appointment.startTime!, appointment.endTime!)}
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(appointment.appointmentStatus!)}`}>
                            {appointment.appointmentStatus}
                          </span>
                        </td>
                        <td className="fw-bold">
                          {appointment.pendingBalance !== null ? `₡${appointment.pendingBalance?.toFixed(2)}` : '-'}
                        </td>
                        <td className="fw-bold">
                          ₡{appointment.totalCost?.toFixed(2) || '0.00'}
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
                            
                            {(appointment.appointmentStatus === 'Pendiente' || appointment.appointmentStatus === 'Confirmada') && (
                              <button
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => handleEditAppointment(appointment.appointmentId!)}
                                title="Editar cita"
                              >
                                <i className="bi bi-pencil"></i>
                              </button>
                            )}
                            
                            {(appointment.appointmentStatus === 'Pendiente' || appointment.appointmentStatus === 'Confirmada') && (
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => handleCancelAppointment(appointment.appointmentId!)}
                                title="Cancelar cita"
                              >
                                <i className="bi bi-x-circle"></i>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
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
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">
                      <i className="bi bi-calendar3 me-2"></i>
                      Fecha
                    </label>
                    <p className="form-control-plaintext">
                      {formatDate(selectedAppointment.appointmentDate!)}
                    </p>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label fw-bold">
                      <i className="bi bi-clock me-2"></i>
                      Hora inicio
                    </label>
                    <p className="form-control-plaintext">
                      {formatTime(selectedAppointment.startTime!)}
                    </p>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label fw-bold">
                      <i className="bi bi-clock-fill me-2"></i>
                      Hora fin
                    </label>
                    <p className="form-control-plaintext">
                      {formatTime(selectedAppointment.endTime!)}
                    </p>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold">
                      <i className="bi bi-info-circle me-2"></i>
                      Estado
                    </label>
                    <p>
                      <span className={`badge ${getStatusBadgeClass(selectedAppointment.appointmentStatus!)}`}>
                        {selectedAppointment.appointmentStatus}
                      </span>
                    </p>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold">
                      <i className="bi bi-cash me-2"></i>
                      Costo total
                    </label>
                    <p className="form-control-plaintext fs-5 text-success fw-bold">
                      ₡{selectedAppointment.totalCost?.toFixed(2) || '0.00'}
                    </p>
                  </div>

                  {selectedAppointment.hairLengthOption && (
                    <div className="col-md-6">
                      <label className="form-label fw-bold">
                        <i className="bi bi-rulers me-2"></i>
                        Largo de pelo
                      </label>
                      <p className="form-control-plaintext">
                        {selectedAppointment.hairLengthOption === 1 ? 'Corto' :
                         selectedAppointment.hairLengthOption === 2 ? 'Largo al mentón' :
                         selectedAppointment.hairLengthOption === 3 ? 'A la altura del hombro' :
                         selectedAppointment.hairLengthOption === 4 ? 'A la altura de la axila' :
                         selectedAppointment.hairLengthOption === 5 ? 'A la mitad de la espalda' :
                         selectedAppointment.hairLengthOption === 6 ? 'A la altura de la cintura' :
                         selectedAppointment.hairLengthOption === 7 ? 'A la altura del coxis' :
                         selectedAppointment.hairLengthOption === 8 ? 'A la altura de los glúteos' :
                         selectedAppointment.hairLengthOption === 9 ? 'Debajo de los glúteos' : 'No especificado'}
                      </p>
                    </div>
                  )}

                  <div className="col-md-6">
                    <label className="form-label fw-bold">
                      <i className="bi bi-exclamation-circle me-2"></i>
                      Saldo pendiente
                    </label>
                    <p className="form-control-plaintext fs-5 text-danger fw-bold">
                      ₡{selectedAppointment.pendingBalance?.toFixed(2) || '0.00'}
                    </p>
                  </div>

                  <div className="col-12">
                    <hr />
                    <h6 className="fw-bold">
                      <i className="bi bi-scissors me-2"></i>
                      Servicios
                    </h6>
                    {selectedAppointment.services && selectedAppointment.services.length > 0 ? (
                      <ul className="list-unstyled">
                        {selectedAppointment.services.map((service: any, idx: number) => (
                          <li key={idx} className="mb-2">
                            <i className="bi bi-check-circle text-success me-2"></i>
                            {service.serviceName} - ₡{service.servicePrice?.toLocaleString()}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted">No hay servicios registrados</p>
                    )}
                  </div>

                  <div className="col-12">
                    <h6 className="fw-bold">
                      <i className="bi bi-box me-2"></i>
                      Productos
                    </h6>
                    {selectedAppointment.products && selectedAppointment.products.length > 0 ? (
                      <ul className="list-unstyled">
                        {selectedAppointment.products.map((product: any, idx: number) => (
                          <li key={idx} className="mb-2">
                            <i className="bi bi-check-circle text-success me-2"></i>
                            {product.productName} (x{product.quantity}) - ₡{product.price?.toLocaleString()}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted">No hay productos registrados</p>
                    )}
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
