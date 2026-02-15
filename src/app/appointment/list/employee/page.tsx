'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AppointmentService } from '@/services/appointment.service';
import { ClientService } from '@/services/client.service';
import { AppointmentReadDto } from '@/models/Appointment';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';
import { PaymentService } from '@/services/payment.service';
import { Payment } from '@/models/Payment';

export default function EmployeeAppointmentPage() {
  const [appointments, setAppointments] = useState<AppointmentReadDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentReadDto | null>(null);
  const [paymentType, setPaymentType] = useState<'complete' | 'partial'>('complete');
  const [partialAmount, setPartialAmount] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const router = useRouter();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailAppointment, setDetailAppointment] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    loadAppointments();
    loadPayments();
  }, []);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await AppointmentService.getAllAppointments();
      console.log('Citas cargadas:', data);
      console.log('Primera cita completa:', data[0]);

      const mappedData = data.map(apt => {
        const clientName =
          apt.client?.name ||
          (apt.client as any)?.fullName ||
          (apt.client as any)?.Name ||
          (apt as any).clientName ||
          'Cliente sin nombre';

        console.log('Cita:', apt.appointmentId, 'Cliente:', clientName, 'Objeto client:', apt.client);

        return {
          appointmentId: apt.appointmentId,
          appointmentDate: apt.appointmentDate,
          startTime: apt.startTime,
          endTime: apt.endTime,
          appointmentStatus: apt.appointmentStatus || 'Pendiente',
          totalCost: apt.totalCost || 0,
          isActive: apt.isActive,
          clientId: apt.clientId,
          clientName: clientName,
          hairLengthOption: apt.hairLengthOption
        };
      });

      setAppointments(mappedData);
    } catch (error) {
      AlertService.error('Error al cargar las citas');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadPayments = async () => {
    try {
      const data = await PaymentService.getAllPayments();
      setPayments(data);
    } catch (error) {
      console.error('Error al cargar pagos:', error);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek, year, month };
  };

  const getAppointmentsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return appointments.filter(apt => {
      const aptDate = new Date(apt.appointmentDate).toISOString().split('T')[0];

      return aptDate === dateStr;
    });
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

  const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth(currentDate);

  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const formatTime = (dateTimeStr: string) => {
    const date = new Date(dateTimeStr);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
  };

  const getStatusColor = (status: string) => {
    const statusMap: { [key: string]: string } = {
      'Pendiente': '#ffc107',
      'Confirmada': '#17a2b8',
      'Completada con saldo pendiente': '#6c757d',
      'Finalizada': '#28a745',
      'Completed': '#28a745',
      'Cancelada': '#dc3545',
      'Cancelled': '#dc3545'
    };
    return statusMap[status] || '#ffc107';
  };

  const handleViewDetails = async (apt: AppointmentReadDto) => {
    try {
      setLoadingDetails(true);
      const [fullDetails, pendingBalance] = await Promise.all([
        AppointmentService.getAppointmentById(apt.appointmentId),
        AppointmentService.getPendingBalance(apt.appointmentId)
      ]);
      setDetailAppointment({ ...fullDetails, pendingBalance, clientName: apt.clientName });
      setShowDetailModal(true);
    } catch (error) {
      console.error('Error al obtener detalles:', error);
      AlertService.error('Error al cargar los detalles de la cita');
    } finally {
      setLoadingDetails(false);
    }
  };

  const getHairLengthLabel = (value: number | null | undefined) => {
    if (!value) return null;
    const labels: { [key: number]: string } = {
      1: 'Corto',
      2: 'Largo al mentón',
      3: 'A la altura del hombro',
      4: 'A la altura de la axila',
      5: 'A la mitad de la espalda',
      6: 'A la altura de la cintura',
      7: 'A la altura del coxis',
      8: 'A la altura de los glúteos',
      9: 'Debajo de los glúteos'
    };
    return labels[value] || 'No especificado';
  };

  const getStatusText = (status: string) => {
    const statusMap: { [key: string]: string } = {
      'Pendiente': 'Pendiente',
      'Confirmada': 'Confirmada',
      'Completada con saldo pendiente': 'Saldo pendiente',
      'Finalizada': 'Finalizada',
      'Completed': 'Completada',
      'Cancelled': 'Cancelada',
      'Cancelada': 'Cancelada',
      'Scheduled': 'Pendiente',
      'Pending': 'Pendiente'
    };
    return statusMap[status] || status;
  };

  const handleFinishAppointment = (appointment: AppointmentReadDto) => {
    setSelectedAppointment(appointment);
    setPaymentType('complete');
    setPartialAmount('');
    setShowPaymentModal(true);
  };

  const handleProcessPayment = async () => {
    if (!selectedAppointment) return;

    setProcessingPayment(true);
    try {
      let paymentAmount = selectedAppointment.totalCost;
      let paymentStatus = 'Pagado';
      let newAppointmentStatus = 'Finalizada';

      if (paymentType === 'partial') {
        paymentAmount = parseFloat(partialAmount);
        if (!paymentAmount || paymentAmount <= 0 || paymentAmount > selectedAppointment.totalCost) {
          AlertService.error('El monto del abono debe ser mayor a 0 y menor o igual al total');
          setProcessingPayment(false);
          return;
        }
        paymentStatus = 'Abono';
        newAppointmentStatus = 'Completada con saldo pendiente';
      }

      await PaymentService.createPayment({
        amount: paymentAmount,
        paymentStatus,
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'Efectivo',
        appointmentId: selectedAppointment.appointmentId
      });

      if (paymentType === 'partial') {
        const abono = selectedAppointment.totalCost - paymentAmount;
        const client = await ClientService.getClientById(selectedAppointment.clientId);
        const nuevoSaldo = (client.pendingBalance || 0) + abono;
        await ClientService.updateClientBalance(selectedAppointment.clientId, nuevoSaldo);
      }

      await AppointmentService.changeAppointmentStatus(
        selectedAppointment.appointmentId,
        newAppointmentStatus
      );

      await loadAppointments();
      await loadPayments();

      const successMessage = paymentType === 'complete'
        ? 'Pago realizado y cita finalizada exitosamente'
        : `Abono registrado. Saldo pendiente actualizado: ₡${(selectedAppointment.totalCost - paymentAmount).toLocaleString()}`;

      AlertService.success(successMessage);
      setShowPaymentModal(false);
      setSelectedAppointment(null);
      setPartialAmount('');
    } catch (error: any) {
      AlertService.error(error.message || 'Error al procesar el pago');
      console.error(error);
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: number) => {
    const confirmed = await AlertService.confirm(
      '¿Cancelar cita?',
      '¿Estás seguro de que deseas cancelar esta cita?',
      'Sí, cancelar',
      'No'
    );

    if (!confirmed) return;

    try {
      await AppointmentService.changeAppointmentStatus(appointmentId, 'Cancelada');
      AlertService.success('Cita cancelada exitosamente');
      await loadAppointments();
    } catch (error) {
      AlertService.error('Error al cancelar la cita');
      console.error(error);
    }
  };

  const handleConfirmAppointment = async (appointmentId: number) => {
    const confirmed = await AlertService.confirm(
      '¿Confirmar cita?',
      '¿Estás seguro de que deseas confirmar esta cita?',
      'Sí, confirmar',
      'No'
    );

    if (!confirmed) return;

    try {
      await AppointmentService.changeAppointmentStatus(appointmentId, 'Confirmada');
      AlertService.success('Cita confirmada exitosamente');
      await loadAppointments();
    } catch (error) {
      AlertService.error('Error al confirmar la cita');
      console.error(error);
    }
  };

  const selectedDayAppointments = selectedDate ? getAppointmentsForDate(selectedDate) : [];
  const filteredAppointments = getFilteredAppointments();

  return (
    <>
      <Navbar />
      <div style={{
        backgroundColor: '#f5ebe0',
        minHeight: '100vh',
        paddingTop: '80px',
        paddingBottom: '40px'
      }}>
        <div className="container py-4">

          <div className="card shadow-sm mb-4" style={{ borderRadius: '15px', border: 'none' }}>
            <div className="card-body">
              <h5 className="mb-3" style={{ color: '#6b4423', fontWeight: '600' }}>
                <i className="bi bi-funnel me-2"></i>Filtrar Citas
              </h5>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label" style={{ fontWeight: '500', color: '#6b4423' }}>
                    Estado
                  </label>
                  <select
                    className="form-select"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    style={{ borderRadius: '10px' }}
                  >
                    <option value="all">Todos los estados</option>
                    <option value="pendiente">Pendiente</option>
                    <option value="confirmada">Confirmada</option>
                    <option value="completada con saldo pendiente">Saldo pendiente</option>
                    <option value="finalizada">Finalizada</option>
                    <option value="cancelada">Cancelada</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label" style={{ fontWeight: '500', color: '#6b4423' }}>
                    Fecha
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    style={{ borderRadius: '10px' }}
                  />
                </div>
              </div>
              {(filterStatus !== 'all' || filterDate) && (
                <div className="mt-3">
                  <button
                    className="btn btn-sm"
                    onClick={() => {
                      setFilterStatus('all');
                      setFilterDate('');
                    }}
                    style={{
                      backgroundColor: '#6b4423',
                      color: 'white',
                      borderRadius: '8px',
                      fontWeight: '500'
                    }}
                  >
                    <i className="bi bi-x-circle me-1"></i>
                    Limpiar filtros
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="row">
            <div className="col-lg-8 mb-4">
              <div className="card shadow-lg" style={{ borderRadius: '20px', border: 'none' }}>
                <div className="card-header" style={{
                  backgroundColor: '#6b4423',
                  color: 'white',
                  borderRadius: '20px 20px 0 0',
                  padding: '20px'
                }}>
                  <div className="d-flex justify-content-between align-items-center">
                    <button
                      className="btn btn-light btn-sm"
                      onClick={previousMonth}
                      style={{ borderRadius: '50%', width: '40px', height: '40px', padding: '0' }}
                    >
                      <i className="bi bi-chevron-left"></i>
                    </button>
                    <h4 className="mb-0 fw-bold">
                      {monthNames[month]} {year}
                    </h4>
                    <button
                      className="btn btn-light btn-sm"
                      onClick={nextMonth}
                      style={{ borderRadius: '50%', width: '40px', height: '40px', padding: '0' }}
                    >
                      <i className="bi bi-chevron-right"></i>
                    </button>
                  </div>
                </div>
                <div className="card-body p-3">
                  <div className="row g-2 mb-2">
                    {dayNames.map(day => (
                      <div key={day} className="col text-center">
                        <div style={{
                          fontWeight: '700',
                          color: '#6b4423',
                          fontSize: '0.9rem',
                          padding: '8px 0'
                        }}>
                          {day}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="row g-2">
                    {[...Array(startingDayOfWeek)].map((_, i) => (
                      <div key={`empty-${i}`} className="col"></div>
                    ))}
                    {[...Array(daysInMonth)].map((_, i) => {
                      const day = i + 1;
                      const date = new Date(year, month, day);
                      const dayAppointments = getAppointmentsForDate(date);
                      const isSelected = selectedDate?.toDateString() === date.toDateString();
                      const isToday = new Date().toDateString() === date.toDateString();

                      return (
                        <div key={day} className="col">
                          <div
                            onClick={() => setSelectedDate(date)}
                            style={{
                              cursor: 'pointer',
                              padding: '12px 8px',
                              borderRadius: '12px',
                              backgroundColor: isSelected ? '#d4b5a0' : (isToday ? '#e8d5c4' : 'white'),
                              border: isSelected ? '3px solid #6b4423' : '2px solid #e0e0e0',
                              minHeight: '100px',
                              transition: 'all 0.3s ease',
                              boxShadow: isSelected ? '0 4px 12px rgba(107, 68, 35, 0.3)' : 'none'
                            }}
                            onMouseEnter={(e) => {
                              if (!isSelected) {
                                e.currentTarget.style.backgroundColor = '#f8f4f0';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 8px rgba(0, 0, 0, 0.1)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isSelected) {
                                e.currentTarget.style.backgroundColor = isToday ? '#e8d5c4' : 'white';
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                              }
                            }}
                          >
                            <div style={{
                              fontWeight: isToday ? '800' : '600',
                              color: isSelected ? 'white' : '#2c1810',
                              fontSize: '1.1rem',
                              marginBottom: '6px',
                              textAlign: 'center'
                            }}>
                              {day}
                            </div>
                            {dayAppointments.length > 0 && (
                              <div className="d-flex flex-column gap-1">
                                {dayAppointments.slice(0, 2).map((apt) => (
                                  <div
                                    key={apt.appointmentId}
                                    style={{
                                      backgroundColor: getStatusColor(apt.appointmentStatus),
                                      color: 'white',
                                      fontSize: '0.7rem',
                                      fontWeight: '600',
                                      padding: '4px 6px',
                                      borderRadius: '6px',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                    }}
                                  >
                                    {formatTime(apt.startTime)}
                                  </div>
                                ))}
                                {dayAppointments.length > 2 && (
                                  <small style={{
                                    color: isSelected ? 'white' : '#6b4423',
                                    fontSize: '0.7rem',
                                    fontWeight: '700',
                                    textAlign: 'center'
                                  }}>
                                    +{dayAppointments.length - 2} más
                                  </small>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="card shadow-lg mb-3" style={{ borderRadius: '20px', border: 'none' }}>
                <div className="card-header" style={{
                  backgroundColor: '#d4b5a0',
                  color: '#2c1810',
                  borderRadius: '20px 20px 0 0',
                  padding: '20px'
                }}>
                  <h5 className="mb-0 fw-bold">
                    <i className="bi bi-calendar-check me-2"></i>
                    {selectedDate
                      ? `${selectedDate.getDate()} de ${monthNames[selectedDate.getMonth()]}`
                      : 'Selecciona un día'}
                  </h5>
                </div>
                <div className="card-body" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                  {!selectedDate ? (
                    <div className="text-center py-5">
                      <i className="bi bi-calendar2-week" style={{ fontSize: '3rem', color: '#d4b5a0' }}></i>
                      <p className="text-muted mt-3">
                        Haz clic en un día del calendario para ver las citas
                      </p>
                    </div>
                  ) : selectedDayAppointments.length === 0 ? (
                    <div className="text-center py-5">
                      <i className="bi bi-calendar-x" style={{ fontSize: '3rem', color: '#d4b5a0' }}></i>
                      <p className="text-muted mt-3">
                        No hay citas programadas para este día
                      </p>
                    </div>
                  ) : (
                    <div>
                      {selectedDayAppointments.map(apt => (
                        <div
                          key={apt.appointmentId}
                          className="card mb-3 shadow-sm"
                          style={{
                            borderRadius: '15px',
                            border: '2px solid #e8d5c4',
                            overflow: 'hidden'
                          }}
                        >
                          <div
                            style={{
                              backgroundColor: getStatusColor(apt.appointmentStatus),
                              padding: '8px 15px'
                            }}
                          >
                            <span
                              style={{
                                color: 'white',
                                fontSize: '0.8rem',
                                fontWeight: '700',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px'
                              }}
                            >
                              {getStatusText(apt.appointmentStatus)}
                            </span>
                          </div>
                          <div className="card-body p-3">
                            <h6 className="mb-3" style={{
                              color: '#2c1810',
                              fontWeight: '700',
                              fontSize: '1.1rem'
                            }}>
                              <i className="bi bi-person-circle me-2"></i>
                              {apt.clientName}
                            </h6>
                            <div className="mb-2">
                              <small style={{ color: '#6b4423', fontWeight: '600' }}>
                                <i className="bi bi-clock me-2"></i>
                                {formatTime(apt.startTime)} - {formatTime(apt.endTime)}
                              </small>
                            </div>
                            <div className="mb-3">
                              <small style={{
                                color: '#6b4423',
                                fontWeight: '700',
                                fontSize: '1rem'
                              }}>
                                <i className="bi bi-cash-stack me-2"></i>
                                ₡{apt.totalCost.toLocaleString()}
                              </small>
                            </div>

                            <button
                              className="btn btn-sm w-100 mb-2"
                              onClick={() => handleViewDetails(apt)}
                              disabled={loadingDetails}
                              style={{
                                backgroundColor: '#e8d5c4',
                                color: '#6b4423',
                                borderRadius: '8px',
                                fontWeight: '600',
                                border: '2px solid #6b4423',
                                padding: '8px'
                              }}
                            >
                              <i className="bi bi-eye me-1"></i>
                              Ver Detalles
                            </button>

                            {(apt.appointmentStatus === 'Pendiente' || apt.appointmentStatus === 'Scheduled' || apt.appointmentStatus === 'Pending') && (
                              <div className="d-flex gap-2">
                                <button
                                  className="btn btn-sm flex-fill"
                                  onClick={() => handleConfirmAppointment(apt.appointmentId)}
                                  style={{
                                    backgroundColor: '#17a2b8',
                                    color: 'white',
                                    borderRadius: '8px',
                                    fontWeight: '600',
                                    border: 'none',
                                    padding: '8px'
                                  }}
                                >
                                  <i className="bi bi-check2-circle me-1"></i>
                                  Confirmar
                                </button>
                                {(apt.pendingBalance === apt.totalCost || apt.pendingBalance === undefined || apt.pendingBalance === null) && (
                                  <button
                                    className="btn btn-sm flex-fill"
                                    onClick={() => handleCancelAppointment(apt.appointmentId)}
                                    style={{
                                      backgroundColor: '#dc3545',
                                      color: 'white',
                                      borderRadius: '8px',
                                      fontWeight: '600',
                                      border: 'none',
                                      padding: '8px'
                                    }}
                                  >
                                    <i className="bi bi-x-circle me-1"></i>
                                    Cancelar
                                  </button>
                                )}
                              </div>
                            )}

                            {apt.appointmentStatus === 'Confirmada' && (
                              <div className="d-flex gap-2">
                                <button
                                  className="btn btn-sm flex-fill"
                                  onClick={() => handleFinishAppointment(apt)}
                                  style={{
                                    backgroundColor: '#28a745',
                                    color: 'white',
                                    borderRadius: '8px',
                                    fontWeight: '600',
                                    border: 'none',
                                    padding: '8px'
                                  }}
                                >
                                  <i className="bi bi-check-circle me-1"></i>
                                  Finalizar
                                </button>
                                {(apt.pendingBalance === apt.totalCost || apt.pendingBalance === undefined || apt.pendingBalance === null) && (
                                  <button
                                    className="btn btn-sm flex-fill"
                                    onClick={() => handleCancelAppointment(apt.appointmentId)}
                                    style={{
                                      backgroundColor: '#dc3545',
                                      color: 'white',
                                      borderRadius: '8px',
                                      fontWeight: '600',
                                      border: 'none',
                                      padding: '8px'
                                    }}
                                  >
                                    <i className="bi bi-x-circle me-1"></i>
                                    Cancelar
                                  </button>
                                )}
                              </div>
                            )}

                            {apt.appointmentStatus === 'Completada con saldo pendiente' && apt.pendingBalance && apt.pendingBalance > 0 && (
                              <button
                                className="btn btn-sm w-100"
                                onClick={() => handleFinishAppointment(apt)}
                                style={{
                                  backgroundColor: '#6c757d',
                                  color: 'white',
                                  borderRadius: '8px',
                                  fontWeight: '600',
                                  border: 'none',
                                  padding: '8px'
                                }}
                              >
                                <i className="bi bi-cash me-1"></i>
                                Registrar Abono
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="card shadow-sm" style={{ borderRadius: '15px', border: 'none' }}>
                <div className="card-body p-3">
                  <h6 className="mb-3" style={{ color: '#2c1810', fontWeight: '700' }}>
                    <i className="bi bi-info-circle me-2"></i>
                    Estados de citas
                  </h6>
                  <div className="d-flex flex-column gap-2">
                    <div className="d-flex align-items-center">
                      <div style={{
                        width: '20px',
                        height: '20px',
                        backgroundColor: '#ffc107',
                        borderRadius: '6px',
                        marginRight: '10px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}></div>
                      <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Pendiente</span>
                    </div>
                    <div className="d-flex align-items-center">
                      <div style={{
                        width: '20px',
                        height: '20px',
                        backgroundColor: '#17a2b8',
                        borderRadius: '6px',
                        marginRight: '10px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}></div>
                      <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Confirmada</span>
                    </div>
                    <div className="d-flex align-items-center">
                      <div style={{
                        width: '20px',
                        height: '20px',
                        backgroundColor: '#28a745',
                        borderRadius: '6px',
                        marginRight: '10px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}></div>
                      <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Finalizada</span>
                    </div>
                    <div className="d-flex align-items-center">
                      <div style={{
                        width: '20px',
                        height: '20px',
                        backgroundColor: '#6c757d',
                        borderRadius: '6px',
                        marginRight: '10px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}></div>
                      <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Saldo pendiente</span>
                    </div>
                    <div className="d-flex align-items-center">
                      <div style={{
                        width: '20px',
                        height: '20px',
                        backgroundColor: '#dc3545',
                        borderRadius: '6px',
                        marginRight: '10px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}></div>
                      <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Cancelada</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {(filterStatus !== 'all' || filterDate) && (
            <div className="row mt-4">
              <div className="col-12">
                <div className="card shadow-lg" style={{ borderRadius: '20px', border: 'none' }}>
                  <div className="card-header" style={{
                    backgroundColor: '#6b4423',
                    color: 'white',
                    borderRadius: '20px 20px 0 0',
                    padding: '20px'
                  }}>
                    <h5 className="mb-0 fw-bold">
                      <i className="bi bi-list-check me-2"></i>
                      Resultados del Filtro ({filteredAppointments.length} citas)
                    </h5>
                  </div>
                  <div className="card-body" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                    {filteredAppointments.length === 0 ? (
                      <div className="text-center py-5">
                        <i className="bi bi-inbox" style={{ fontSize: '3rem', color: '#d4b5a0' }}></i>
                        <p className="text-muted mt-3">
                          No se encontraron citas con los filtros seleccionados
                        </p>
                      </div>
                    ) : (
                      <div className="row g-3">
                        {filteredAppointments.map(apt => (
                          <div key={apt.appointmentId} className="col-md-6 col-lg-4">
                            <div
                              className="card h-100 shadow-sm"
                              style={{
                                borderRadius: '15px',
                                border: '2px solid #e8d5c4'
                              }}
                            >
                              <div
                                style={{
                                  backgroundColor: getStatusColor(apt.appointmentStatus),
                                  padding: '8px 15px'
                                }}
                              >
                                <span
                                  style={{
                                    color: 'white',
                                    fontSize: '0.8rem',
                                    fontWeight: '700',
                                    textTransform: 'uppercase'
                                  }}
                                >
                                  {getStatusText(apt.appointmentStatus)}
                                </span>
                              </div>
                              <div className="card-body">
                                <h6 style={{ color: '#6b4423', fontWeight: '600', marginBottom: '10px' }}>
                                  <i className="bi bi-person-fill me-2"></i>
                                  {apt.clientName}
                                </h6>
                                <div className="mb-2">
                                  <small style={{ color: '#8b6f47' }}>
                                    <i className="bi bi-calendar3 me-1"></i>
                                    {new Date(apt.appointmentDate).toLocaleDateString('es-CR')}
                                  </small>
                                </div>
                                <div className="mb-2">
                                  <small style={{ color: '#8b6f47' }}>
                                    <i className="bi bi-clock me-1"></i>
                                    {new Date(apt.startTime).toLocaleTimeString('es-CR', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </small>
                                </div>
                                <div className="mb-3">
                                  <strong style={{ color: '#6b4423' }}>
                                    ₡{apt.totalCost.toLocaleString()}
                                  </strong>
                                </div>

                                {(apt.appointmentStatus === 'Pendiente' || apt.appointmentStatus === 'Scheduled' || apt.appointmentStatus === 'Pending') && (
                                  <div className="d-flex gap-2">
                                    <button
                                      className="btn btn-sm"
                                      onClick={() => handleConfirmAppointment(apt.appointmentId)}
                                      style={{
                                        backgroundColor: '#17a2b8',
                                        color: 'white',
                                        borderRadius: '8px',
                                        fontWeight: '600',
                                        border: 'none',
                                        padding: '6px',
                                        flex: '1',
                                        fontSize: '0.8rem'
                                      }}
                                    >
                                      <i className="bi bi-check2-circle me-1"></i>
                                      Confirmar
                                    </button>
                                    {(apt.pendingBalance === apt.totalCost || apt.pendingBalance === undefined || apt.pendingBalance === null) && (
                                      <button
                                        className="btn btn-sm"
                                        onClick={() => handleCancelAppointment(apt.appointmentId)}
                                        style={{
                                          backgroundColor: '#dc3545',
                                          color: 'white',
                                          borderRadius: '8px',
                                          fontWeight: '600',
                                          border: 'none',
                                          padding: '6px',
                                          flex: '1',
                                          fontSize: '0.8rem'
                                        }}
                                      >
                                        <i className="bi bi-x-circle me-1"></i>
                                        Cancelar
                                      </button>
                                    )}
                                  </div>
                                )}

                                {apt.appointmentStatus === 'Confirmada' && (
                                  <div className="d-flex gap-2">
                                    <button
                                      className="btn btn-sm"
                                      onClick={() => handleFinishAppointment(apt)}
                                      style={{
                                        backgroundColor: '#28a745',
                                        color: 'white',
                                        borderRadius: '8px',
                                        fontWeight: '600',
                                        border: 'none',
                                        padding: '6px',
                                        flex: '1',
                                        fontSize: '0.8rem'
                                      }}
                                    >
                                      <i className="bi bi-check-circle me-1"></i>
                                      Finalizar
                                    </button>
                                    {(apt.pendingBalance === apt.totalCost || apt.pendingBalance === undefined || apt.pendingBalance === null) && (
                                      <button
                                        className="btn btn-sm"
                                        onClick={() => handleCancelAppointment(apt.appointmentId)}
                                        style={{
                                          backgroundColor: '#dc3545',
                                          color: 'white',
                                          borderRadius: '8px',
                                          fontWeight: '600',
                                          border: 'none',
                                          padding: '6px',
                                          flex: '1',
                                          fontSize: '0.8rem'
                                        }}
                                      >
                                        <i className="bi bi-x-circle me-1"></i>
                                        Cancelar
                                      </button>
                                    )}
                                  </div>
                                )}

                                {apt.appointmentStatus === 'Completada con saldo pendiente' && apt.pendingBalance && apt.pendingBalance > 0 && (
                                  <button
                                    className="btn btn-sm w-100"
                                    onClick={() => handleFinishAppointment(apt)}
                                    style={{
                                      backgroundColor: '#6c757d',
                                      color: 'white',
                                      borderRadius: '8px',
                                      fontWeight: '600',
                                      border: 'none',
                                      padding: '6px',
                                      fontSize: '0.8rem'
                                    }}
                                  >
                                    <i className="bi bi-cash me-1"></i>
                                    Registrar Abono
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showPaymentModal && selectedAppointment && (
        <div
          className="modal fade show"
          style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header" style={{ backgroundColor: '#6b4423', color: 'white' }}>
                <h5 className="modal-title fw-bold">Finalizar Cita</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedAppointment(null);
                    setPartialAmount('');
                  }}
                ></button>
              </div>
              <div className="modal-body">
                <div className="row mb-4">
                  <div className="col-md-6">
                    <div className="p-3 rounded" style={{ backgroundColor: '#f5ebe0' }}>
                      <p className="mb-2 text-muted small">CLIENTE</p>
                      <p className="fw-bold" style={{ color: '#6b4423', fontSize: '1.1rem' }}>
                        {selectedAppointment.clientName}
                      </p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="p-3 rounded" style={{ backgroundColor: '#f5ebe0' }}>
                      <p className="mb-2 text-muted small">TOTAL DE LA CITA</p>
                      <p className="fw-bold" style={{ color: '#28a745', fontSize: '1.1rem' }}>
                        ₡{selectedAppointment.totalCost.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>

                {selectedAppointment.hairLengthOption && (
                  <div className="row mb-4">
                    <div className="col-12">
                      <div className="p-3 rounded" style={{ backgroundColor: '#f5ebe0' }}>
                        <p className="mb-2 text-muted small">
                          <i className="bi bi-rulers me-2"></i>LARGO DE PELO
                        </p>
                        <p className="fw-bold" style={{ color: '#6b4423', fontSize: '1.1rem' }}>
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
                    </div>
                  </div>
                )}

                <div className="mb-4">
                  <h6 className="fw-bold mb-3" style={{ color: '#2c1810' }}>
                    Selecciona cómo deseas procesar el pago:
                  </h6>

                  <div className="row g-3">
                    {/* Opción: Pagar Completo */}
                    <div className="col-md-6">
                      <div
                        className="p-3 rounded border-2 cursor-pointer"
                        style={{
                          backgroundColor: paymentType === 'complete' ? '#d4f1d4' : '#fafafa',
                          borderColor: paymentType === 'complete' ? '#28a745' : '#e0e0e0',
                          cursor: 'pointer',
                          transition: 'all 0.3s'
                        }}
                        onClick={() => {
                          setPaymentType('complete');
                          setPartialAmount('');
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div className="form-check">
                          <input
                            className="form-check-input"
                            type="radio"
                            name="paymentType"
                            id="complete"
                            checked={paymentType === 'complete'}
                            onChange={() => {
                              setPaymentType('complete');
                              setPartialAmount('');
                            }}
                          />
                          <label className="form-check-label fw-bold" htmlFor="complete" style={{ cursor: 'pointer', width: '100%' }}>
                            <i className="bi bi-check-circle me-2" style={{ color: '#28a745' }}></i>
                            Pagar Completo
                          </label>
                        </div>
                        <p className="ms-4 mt-2 mb-0 small text-muted">
                          Se registrará el pago total de ₡{selectedAppointment.totalCost.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Opción: Abono */}
                    <div className="col-md-6">
                      <div
                        className="p-3 rounded border-2 cursor-pointer"
                        style={{
                          backgroundColor: paymentType === 'partial' ? '#fff3cd' : '#fafafa',
                          borderColor: paymentType === 'partial' ? '#ffc107' : '#e0e0e0',
                          cursor: 'pointer',
                          transition: 'all 0.3s'
                        }}
                        onClick={() => setPaymentType('partial')}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div className="form-check">
                          <input
                            className="form-check-input"
                            type="radio"
                            name="paymentType"
                            id="partial"
                            checked={paymentType === 'partial'}
                            onChange={() => setPaymentType('partial')}
                          />
                          <label className="form-check-label fw-bold" htmlFor="partial" style={{ cursor: 'pointer', width: '100%' }}>
                            <i className="bi bi-coin me-2" style={{ color: '#ffc107' }}></i>
                            Abonar
                          </label>
                        </div>
                        <p className="ms-4 mt-2 mb-0 small text-muted">
                          El restante se sumará al saldo pendiente
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {paymentType === 'partial' && (
                  <div className="mb-4">
                    <label className="form-label fw-bold" style={{ color: '#2c1810' }}>
                      Monto del Abono
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">₡</span>
                      <input
                        type="number"
                        className="form-control"
                        min={0.01}
                        max={selectedAppointment.totalCost}
                        step={0.01}
                        value={partialAmount}
                        onChange={(e) => setPartialAmount(e.target.value)}
                        placeholder="Ingresa el monto"
                        style={{ borderRadius: '0 8px 8px 0' }}
                      />
                    </div>
                    {partialAmount && (
                      <div className="mt-3 p-3 rounded" style={{ backgroundColor: '#f9f9f9', border: '1px solid #e0e0e0' }}>
                        <div className="row">
                          <div className="col-6">
                            <p className="small text-muted mb-1">Monto a pagar:</p>
                            <p className="fw-bold" style={{ color: '#28a745' }}>
                              ₡{parseFloat(partialAmount).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                          </div>
                          <div className="col-6">
                            <p className="small text-muted mb-1">Saldo pendiente:</p>
                            <p className="fw-bold" style={{ color: '#dc3545' }}>
                              ₡{(selectedAppointment.totalCost - parseFloat(partialAmount || '0')).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="modal-footer" style={{ borderTop: '1px solid #e0e0e0' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedAppointment(null);
                    setPartialAmount('');
                  }}
                  disabled={processingPayment}
                >
                  Cancelar
                </button>
                <button
                  className="btn"
                  onClick={handleProcessPayment}
                  disabled={processingPayment || (paymentType === 'partial' && (!partialAmount || parseFloat(partialAmount) <= 0))}
                  style={{
                    backgroundColor: '#6b4423',
                    color: 'white',
                    fontWeight: '600'
                  }}
                >
                  {processingPayment ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      Procesando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-circle me-2"></i>
                      {paymentType === 'complete' ? 'Pagar Completo' : 'Registrar Abono'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && detailAppointment && (
        <div
          className="modal fade show"
          style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}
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
                      <i className="bi bi-person me-2"></i>
                      Cliente
                    </label>
                    <p className="form-control-plaintext">{detailAppointment.clientName}</p>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold">
                      <i className="bi bi-calendar3 me-2"></i>
                      Fecha
                    </label>
                    <p className="form-control-plaintext">
                      {new Date(detailAppointment.appointmentDate).toLocaleDateString('es-CR')}
                    </p>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label fw-bold">
                      <i className="bi bi-clock me-2"></i>
                      Hora inicio
                    </label>
                    <p className="form-control-plaintext">
                      {formatTime(detailAppointment.startTime)}
                    </p>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label fw-bold">
                      <i className="bi bi-clock-fill me-2"></i>
                      Hora fin
                    </label>
                    <p className="form-control-plaintext">
                      {formatTime(detailAppointment.endTime)}
                    </p>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold">
                      <i className="bi bi-info-circle me-2"></i>
                      Estado
                    </label>
                    <p>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: getStatusColor(detailAppointment.appointmentStatus),
                          fontSize: '0.9rem',
                          padding: '8px 12px'
                        }}
                      >
                        {getStatusText(detailAppointment.appointmentStatus)}
                      </span>
                    </p>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold">
                      <i className="bi bi-cash me-2"></i>
                      Costo total
                    </label>
                    <p className="form-control-plaintext fs-5 text-success fw-bold">
                      ₡{detailAppointment.totalCost?.toLocaleString()}
                    </p>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-bold">
                      <i className="bi bi-exclamation-circle me-2"></i>
                      Saldo pendiente
                    </label>
                    <p className="form-control-plaintext fs-5 text-danger fw-bold">
                      ₡{detailAppointment.pendingBalance?.toLocaleString() || '0'}
                    </p>
                  </div>

                  {detailAppointment.hairLengthOption && (
                    <div className="col-md-6">
                      <label className="form-label fw-bold">
                        <i className="bi bi-rulers me-2"></i>
                        Largo de pelo
                      </label>
                      <p className="form-control-plaintext">
                        {getHairLengthLabel(detailAppointment.hairLengthOption)}
                      </p>
                    </div>
                  )}

                  <div className="col-12">
                    <hr />
                    <h6 className="fw-bold">
                      <i className="bi bi-scissors me-2"></i>
                      Servicios
                    </h6>
                    {detailAppointment.services && detailAppointment.services.length > 0 ? (
                      <ul className="list-unstyled">
                        {detailAppointment.services.map((service: any, idx: number) => (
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
                    {detailAppointment.products && detailAppointment.products.length > 0 ? (
                      <ul className="list-unstyled">
                        {detailAppointment.products.map((product: any, idx: number) => (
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
                {(detailAppointment.appointmentStatus === 'Pendiente' || detailAppointment.appointmentStatus === 'Scheduled' || detailAppointment.appointmentStatus === 'Pending') && (
                  <>
                    <button
                      className="btn"
                      onClick={async () => {
                        await handleConfirmAppointment(detailAppointment.appointmentId);
                        setShowDetailModal(false);
                      }}
                      style={{
                        backgroundColor: '#17a2b8',
                        color: 'white',
                        fontWeight: '600',
                        borderRadius: '10px'
                      }}
                    >
                      <i className="bi bi-check2-circle me-2"></i>
                      Confirmar
                    </button>
                    <button
                      className="btn"
                      onClick={async () => {
                        await handleCancelAppointment(detailAppointment.appointmentId);
                        setShowDetailModal(false);
                      }}
                      style={{
                        backgroundColor: '#dc3545',
                        color: 'white',
                        fontWeight: '600',
                        borderRadius: '10px'
                      }}
                    >
                      <i className="bi bi-x-circle me-2"></i>
                      Cancelar
                    </button>
                  </>
                )}

                {detailAppointment.appointmentStatus === 'Confirmada' && (
                  <>
                    <button
                      className="btn"
                      onClick={() => {
                        setShowDetailModal(false);
                        handleFinishAppointment(detailAppointment);
                      }}
                      style={{
                        backgroundColor: '#28a745',
                        color: 'white',
                        fontWeight: '600',
                        borderRadius: '10px'
                      }}
                    >
                      <i className="bi bi-check-circle me-2"></i>
                      Finalizar
                    </button>
                    <button
                      className="btn"
                      onClick={async () => {
                        await handleCancelAppointment(detailAppointment.appointmentId);
                        setShowDetailModal(false);
                      }}
                      style={{
                        backgroundColor: '#dc3545',
                        color: 'white',
                        fontWeight: '600',
                        borderRadius: '10px'
                      }}
                    >
                      <i className="bi bi-x-circle me-2"></i>
                      Cancelar
                    </button>
                  </>
                )}

                {detailAppointment.appointmentStatus === 'Completada con saldo pendiente' && (
                  <button
                    className="btn"
                    onClick={() => {
                      setShowDetailModal(false);
                      handleFinishAppointment(detailAppointment);
                    }}
                    style={{
                      backgroundColor: '#6c757d',
                      color: 'white',
                      fontWeight: '600',
                      borderRadius: '10px'
                    }}
                  >
                    <i className="bi bi-cash me-2"></i>
                    Registrar Abono
                  </button>
                )}

                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowDetailModal(false)}
                  style={{
                    backgroundColor: '#6b4423',
                    color: 'white',
                    borderRadius: '10px',
                    fontWeight: '600'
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


