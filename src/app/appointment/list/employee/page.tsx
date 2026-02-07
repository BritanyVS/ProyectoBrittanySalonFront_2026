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

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await AppointmentService.getAllAppointments();
      console.log('Citas cargadas:', data);
      console.log('Primera cita completa:', data[0]);
      
      const mappedData = data.map(apt => {
        const clientName = 
          apt.client?.fullName ||
          (apt.client as any)?.Name ||
          (apt as any).clientName ||
          'Cliente sin nombre';
        
        console.log('Cita:', apt.appointmentId, 'Cliente:', clientName, 'Objeto client:', apt.client);
        
        return {
          appointmentId: apt.appointmentId,
          appointmentDate: apt.appointmentDate,
          startTime: apt.startTime,
          endTime: apt.endTime,
          appointmentStatus: apt.appointmentStatus,
          totalCost: apt.totalCost,
          isActive: apt.isActive,
          clientId: apt.clientId,
          clientName: clientName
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
      'Completada': '#28a745',
      'Completed': '#28a745',
      'Cancelada': '#dc3545',
      'Cancelled': '#dc3545'
    };
    return statusMap[status] || '#ffc107';
  };

  const getStatusText = (status: string) => {
    const statusMap: { [key: string]: string } = {
      'Pendiente': 'Pendiente',
      'Completed': 'Completada',
      'Completada': 'Completada',
      'Cancelled': 'Cancelada',
      'Cancelada': 'Cancelada',
      'Scheduled': 'Pendiente',
      'Pending': 'Pendiente'
    };
    console.log('Estado original:', status, '-> Estado mapeado:', statusMap[status] || status);
    return statusMap[status] || status;
  };

  const handleFinishAppointment = (appointment: AppointmentReadDto) => {
    // Redirigir a la página de crear pago con el appointmentId
    router.push(`/payment/create?appointmentId=${appointment.appointmentId}`);
  };

  const handleProcessPayment = async () => {
    if (!selectedAppointment) return;

    console.log('=== INICIANDO PROCESO DE PAGO ===');
    console.log('Cita seleccionada:', selectedAppointment);
    console.log('Tipo de pago:', paymentType);
    console.log('Monto parcial:', partialAmount);

    if (paymentType === 'partial') {
      const amount = parseFloat(partialAmount);
      if (!amount || amount <= 0 || amount > selectedAppointment.totalCost) {
        AlertService.error('El monto del abono debe ser mayor a 0 y menor o igual al total');
        return;
      }
    }

    setProcessingPayment(true);

    try {
      console.log('1. Obteniendo información del cliente:', selectedAppointment.clientId);
      const client = await ClientService.getClientById(selectedAppointment.clientId);
      console.log('Cliente obtenido:', client);
      
      const currentBalance = Number(client.pendingBalance || 0);
      let newPendingBalance = currentBalance;
      console.log('Saldo pendiente actual del cliente:', currentBalance);
      
      if (paymentType === 'complete') {
        console.log('Pago completo - no se agrega saldo');
      } else {
        const partialAmountNum = parseFloat(partialAmount);
        const remainingAmount = selectedAppointment.totalCost - partialAmountNum;
        newPendingBalance = currentBalance + remainingAmount;
        console.log('Pago parcial:', {
          totalCita: selectedAppointment.totalCost,
          abono: partialAmountNum,
          restanteCita: remainingAmount,
          saldoAnterior: currentBalance,
          nuevoSaldo: newPendingBalance
        });
      }

      const previousBalance = Number(client.pendingBalance || 0);
      if (newPendingBalance !== previousBalance) {
        console.log('2. Actualizando saldo del cliente:', {
          clientId: selectedAppointment.clientId,
          saldoAnterior: previousBalance,
          nuevoSaldo: newPendingBalance
        });
        
        try {
          await ClientService.updateClientBalance(selectedAppointment.clientId, newPendingBalance);
          console.log('Saldo del cliente actualizado correctamente');
        } catch (clientError) {
          console.error('Error al actualizar saldo del cliente:', clientError);
          throw new Error('No se pudo actualizar el saldo del cliente');
        }
      } else {
        console.log('No hay cambios en el saldo del cliente');
      }

      console.log('3. Actualizando cita', selectedAppointment.appointmentId, 'a Completada');
      await AppointmentService.updateAppointmentStatus(selectedAppointment.appointmentId, 'Completada');
      console.log('Cita actualizada exitosamente');

      await new Promise(resolve => setTimeout(resolve, 1000));

      console.log('4. Recargando citas...');
      await loadAppointments();

      AlertService.success('Cita finalizada exitosamente');
      setShowPaymentModal(false);
      setSelectedAppointment(null);
    } catch (error: any) {
      AlertService.error(error.message || 'Error al procesar el pago');
      console.error(error);
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: number) => {
    if (!confirm('¿Estás seguro de que deseas cancelar esta cita?')) return;

    try {
      await AppointmentService.cancelAppointment(appointmentId);
      AlertService.success('Cita cancelada exitosamente');
      await loadAppointments();
    } catch (error) {
      AlertService.error('Error al cancelar la cita');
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
                    <option value="completada">Completada</option>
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
                            
                            {(apt.appointmentStatus === 'Pendiente' || apt.appointmentStatus === 'Scheduled' || apt.appointmentStatus === 'Pending') && (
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
                              </div>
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
                        backgroundColor: '#28a745',
                        borderRadius: '6px',
                        marginRight: '10px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}></div>
                      <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>Completada</span>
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
                                  </div>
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
          className="modal show d-block" 
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => !processingPayment && setShowPaymentModal(false)}
        >
          <div 
            className="modal-dialog modal-dialog-centered"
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
                  <i className="bi bi-cash-coin me-2"></i>
                  Finalizar Cita
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => setShowPaymentModal(false)}
                  disabled={processingPayment}
                ></button>
              </div>
              <div className="modal-body p-4">
                <div className="mb-4">
                  <h6 className="fw-bold" style={{ color: '#2c1810' }}>
                    Cliente: {selectedAppointment.clientName}
                  </h6>
                  <p className="mb-1" style={{ color: '#6b4423' }}>
                    <strong>Total de la cita:</strong> ₡{selectedAppointment.totalCost.toLocaleString()}
                  </p>
                </div>

                <div className="mb-4">
                  <label className="form-label fw-bold" style={{ color: '#2c1810' }}>
                    Tipo de Pago
                  </label>
                  <div className="d-flex gap-3">
                    <div 
                      className="form-check flex-fill p-3" 
                      style={{ 
                        border: paymentType === 'complete' ? '2px solid #6b4423' : '2px solid #e0e0e0',
                        borderRadius: '12px',
                        backgroundColor: paymentType === 'complete' ? '#f5ebe0' : 'white',
                        cursor: 'pointer'
                      }}
                      onClick={() => setPaymentType('complete')}
                    >
                      <input
                        className="form-check-input"
                        type="radio"
                        name="paymentType"
                        checked={paymentType === 'complete'}
                        onChange={() => setPaymentType('complete')}
                        style={{ cursor: 'pointer' }}
                      />
                      <label className="form-check-label ms-2 fw-600" style={{ cursor: 'pointer' }}>
                        Pago Completo
                      </label>
                    </div>
                    <div 
                      className="form-check flex-fill p-3" 
                      style={{ 
                        border: paymentType === 'partial' ? '2px solid #6b4423' : '2px solid #e0e0e0',
                        borderRadius: '12px',
                        backgroundColor: paymentType === 'partial' ? '#f5ebe0' : 'white',
                        cursor: 'pointer'
                      }}
                      onClick={() => setPaymentType('partial')}
                    >
                      <input
                        className="form-check-input"
                        type="radio"
                        name="paymentType"
                        checked={paymentType === 'partial'}
                        onChange={() => setPaymentType('partial')}
                        style={{ cursor: 'pointer' }}
                      />
                      <label className="form-check-label ms-2 fw-600" style={{ cursor: 'pointer' }}>
                        Abono
                      </label>
                    </div>
                  </div>
                </div>

                {paymentType === 'partial' && (
                  <div className="mb-4">
                    <label className="form-label fw-bold" style={{ color: '#2c1810' }}>
                      Monto del Abono
                    </label>
                    <div className="input-group">
                      <span className="input-group-text" style={{ backgroundColor: '#e8d5c4', border: '2px solid #d4b5a0' }}>
                        ₡
                      </span>
                      <input
                        type="number"
                        className="form-control"
                        value={partialAmount}
                        onChange={(e) => setPartialAmount(e.target.value)}
                        placeholder="0.00"
                        min="0"
                        max={selectedAppointment.totalCost}
                        step="0.01"
                        style={{ 
                          border: '2px solid #d4b5a0',
                          borderLeft: 'none'
                        }}
                      />
                    </div>
                    {partialAmount && (
                      <small className="text-muted d-block mt-2">
                        Saldo pendiente: ₡{(selectedAppointment.totalCost - parseFloat(partialAmount || '0')).toLocaleString()}
                      </small>
                    )}
                  </div>
                )}

                <div 
                  className="alert alert-info d-flex align-items-start" 
                  style={{ 
                    backgroundColor: '#e8f4f8', 
                    border: '1px solid #bee5eb',
                    borderRadius: '10px'
                  }}
                >
                  <i className="bi bi-info-circle me-2 mt-1"></i>
                  <div>
                    <small>
                      {paymentType === 'complete' 
                        ? 'El estado de la cita cambiará a "Completada".'
                        : 'El saldo restante se agregará al saldo pendiente del cliente.'}
                    </small>
                  </div>
                </div>
              </div>
              <div className="modal-footer" style={{ borderTop: '2px solid #e8d5c4' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowPaymentModal(false)}
                  disabled={processingPayment}
                  style={{ borderRadius: '10px', fontWeight: '600' }}
                >
                  Cancelar
                </button>
                <button 
                  type="button" 
                  className="btn"
                  onClick={handleProcessPayment}
                  disabled={processingPayment || (paymentType === 'partial' && !partialAmount)}
                  style={{ 
                    backgroundColor: '#28a745',
                    color: 'white',
                    borderRadius: '10px',
                    fontWeight: '600',
                    border: 'none'
                  }}
                >
                  {processingPayment ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Procesando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-circle me-2"></i>
                      Confirmar
                    </>
                  )}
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

