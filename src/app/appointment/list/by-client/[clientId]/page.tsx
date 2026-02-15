'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppointmentService } from '@/services/appointment.service';
import { ClientService } from '@/services/client.service';
import { Appointment } from '@/models/Appointment';
import { Client } from '@/models/Client';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function ClientAppointmentsPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = Number(params.clientId);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    if (clientId) {
      loadData();
    }
  }, [clientId]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      require('bootstrap/dist/js/bootstrap.bundle.min.js');
    }
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [clientId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [appointmentsData, clientData] = await Promise.all([
        AppointmentService.getAppointmentsByClientId(clientId),
        ClientService.getClientById(clientId)
      ]);
      
      const appointmentsWithBalance = await Promise.all(
        appointmentsData.map(async (apt) => ({
          ...apt,
          pendingBalance: await AppointmentService.getPendingBalance(apt.appointmentId!)
        }))
      );
      
      setAppointments(appointmentsWithBalance);
      setClient(clientData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      await AlertService.error('Error', 'No se pudieron cargar los datos del cliente');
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
      await AlertService.error('Error', 'No se pudieron cargar los detalles de la cita');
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
        loadData();
      } catch (error) {
        await AlertService.error('Error', 'No se pudo cancelar la cita');
        console.error(error);
      }
    }
  };

  const handleConfirmAppointment = async (appointmentId: number) => {
    try {
      await AppointmentService.changeAppointmentStatus(appointmentId, 'Confirmada');
      await AlertService.success('¡Confirmada!', 'La cita ha sido confirmada correctamente');
      loadData();
    } catch (error) {
      await AlertService.error('Error', 'No se pudo confirmar la cita');
      console.error(error);
    }
  };

  const handlePaymentClick = (appointmentId: number) => {
    router.push(`/appointment/payment/${appointmentId}`);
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

  const calculateTotalPendingBalance = (appointments: Appointment[]) => {
    return appointments.reduce((total, appointment) => {
      return total + (appointment.pendingBalance || 0);
    }, 0);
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
          <button
            className="btn btn-outline-secondary mb-3"
            onClick={() => router.back()}
          >
            <i className="bi bi-arrow-left me-2"></i>
            Volver
          </button>

          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h1>Citas de {client?.name}</h1>
              <p className="text-muted">
                <i className="bi bi-envelope me-2"></i>
                {client?.email}
                {client?.phone && (
                  <>
                    <i className="bi bi-telephone ms-3 me-2"></i>
                    {client.phone}
                  </>
                )}
              </p>
            </div>
            <div className="text-end">
              <div className="mb-3">
                <div className="badge bg-danger fs-5 px-4 py-3 d-block mb-2">
                  <i className="bi bi-exclamation-circle me-2"></i>
                  Saldo pendiente total: ₡{calculateTotalPendingBalance(appointments).toFixed(2)}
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
                            
                            {appointment.appointmentStatus === 'Pendiente' && (
                              <button
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => handleConfirmAppointment(appointment.appointmentId!)}
                                title="Confirmar cita"
                              >
                                <i className="bi bi-check2-circle"></i>
                              </button>
                            )}
                            
                            {(appointment.appointmentStatus === 'Confirmada' || appointment.appointmentStatus === 'Completada con saldo pendiente') && 
                             appointment.pendingBalance !== null && appointment.pendingBalance !== undefined && appointment.pendingBalance > 0 && (
                              <button
                                className="btn btn-sm btn-outline-success"
                                onClick={() => handlePaymentClick(appointment.appointmentId!)}
                                title="Registrar pago/abono"
                              >
                                <i className="bi bi-cash-coin"></i>
                              </button>
                            )}
                            
                            {(appointment.appointmentStatus === 'Pendiente' || appointment.appointmentStatus === 'Confirmada') && 
                             (appointment.pendingBalance === appointment.totalCost || appointment.pendingBalance === undefined || appointment.pendingBalance === null) && (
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
          className="modal fade show"
          style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => setShowDetailModal(false)}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header bg-info text-white">
                <h5 className="modal-title">
                  <i className="bi bi-calendar-check me-2"></i>
                  Detalles de la Cita
                </h5>
                <button
                  className="btn-close btn-close-white"
                  onClick={() => setShowDetailModal(false)}
                />
              </div>
              <div className="modal-body">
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
                      <i className="bi bi-person me-2"></i>
                      Cliente
                    </h6>
                    <p className="form-control-plaintext">{client?.name}</p>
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
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowDetailModal(false)}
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
