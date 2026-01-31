'use client';

import { useState, useEffect } from 'react';
import { Appointment } from '@/models/Appointment';
import { AppointmentService } from '@/services/appointment.service';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import 'bootstrap/dist/css/bootstrap.min.css';
import React from 'react';

export default function AppointmentsCalendarPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const data = await AppointmentService.getAllAppointments();
      setAppointments(data);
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

    return { daysInMonth, startingDayOfWeek };
  };

  const getAppointmentsForDate = (date: Date) => {
    return appointments.filter(apt => {
      const aptDate = new Date(apt.appointmentDate);
      return aptDate.toDateString() === date.toDateString();
    });
  };

  const changeMonth = (increment: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + increment, 1));
    setSelectedDate(null);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
  };

  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes('pendiente')) return '#ffc107';
    if (statusLower.includes('confirmada')) return '#17a2b8';
    if (statusLower.includes('completada')) return '#28a745';
    if (statusLower.includes('cancelada')) return '#dc3545';
    return '#6c757d';
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-CR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
  const monthName = currentDate.toLocaleDateString('es-CR', { month: 'long', year: 'numeric' });

  const renderCalendarDays = () => {
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Días vacíos al inicio
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(
        <div key={`empty-${i}`} className="border p-2" style={{ 
          aspectRatio: '1/1',
          minHeight: '100px',
          backgroundColor: '#f8f9fa'
        }}></div>
      );
    }

    // Días del mes
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      date.setHours(0, 0, 0, 0);
      const dayAppointments = getAppointmentsForDate(date);
      const isToday = date.getTime() === today.getTime();
      const isSelected = selectedDate && date.getTime() === selectedDate.getTime();

      days.push(
        <div
          key={day}
          onClick={() => setSelectedDate(date)}
          className="border p-2 d-flex flex-column"
          style={{
            aspectRatio: '1/1',
            minHeight: '100px',
            cursor: 'pointer',
            backgroundColor: isSelected ? '#e8d5c4' : (isToday ? '#f5ebe0' : 'white'),
            borderColor: isToday ? '#6b4423' : '#dee2e6',
            borderWidth: isToday ? '3px' : '1px',
            transition: 'all 0.2s ease',
            overflow: 'hidden'
          }}
          onMouseEnter={(e) => {
            if (!isSelected) e.currentTarget.style.backgroundColor = '#f8f9fa';
          }}
          onMouseLeave={(e) => {
            if (!isSelected) e.currentTarget.style.backgroundColor = isToday ? '#f5ebe0' : 'white';
          }}
        >
          <div className="d-flex justify-content-between align-items-center mb-1">
            <strong style={{ 
              color: isToday ? '#6b4423' : '#2c1810',
              fontSize: isToday ? '1.2rem' : '1rem',
              fontWeight: isToday ? '700' : '600'
            }}>
              {day}
            </strong>
            {dayAppointments.length > 0 && (
              <span 
                className="badge rounded-pill"
                style={{ 
                  backgroundColor: '#6b4423',
                  fontSize: '0.65rem',
                  padding: '3px 6px'
                }}
              >
                {dayAppointments.length}
              </span>
            )}
          </div>
          <div className="flex-grow-1" style={{ overflowY: 'auto', overflowX: 'hidden' }}>
            {dayAppointments.slice(0, 3).map((apt) => (
              <div
                key={apt.appointmentId}
                className="mb-1 px-1"
                style={{
                  backgroundColor: getStatusColor(apt.appointmentStatus),
                  color: 'white',
                  fontSize: '0.65rem',
                  borderRadius: '3px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  lineHeight: '1.4',
                  padding: '2px 4px'
                }}
                title={`${formatTime(apt.startTime)} - ${apt.client?.fullName || `Cliente ${apt.clientId}`}`}
              >
                {formatTime(apt.startTime)}
              </div>
            ))}
            {dayAppointments.length > 3 && (
              <div style={{ fontSize: '0.65rem', color: '#6b4423', fontWeight: '600', padding: '2px 4px' }}>
                +{dayAppointments.length - 3}
              </div>
            )}
          </div>
        </div>
      );
    }

    return days;
  };

  if (loading) {
    return (
      <div className="container mt-5 text-center">
        <div className="spinner-border" style={{ color: '#6b4423' }} role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
      </div>
    );
  }

  const selectedDayAppointments = selectedDate ? getAppointmentsForDate(selectedDate) : [];

  return (
    <React.Fragment>
      <Navbar />
      <div className="container-fluid py-4" style={{ backgroundColor: '#f5ebe0', minHeight: '100vh' }}>
        <div className="container-fluid px-4">
        {/* Header */}
        <div className="mb-4">
          <h1 style={{ color: '#2c1810', fontWeight: '300', fontSize: '2.5rem' }}>
            Calendario de Citas
          </h1>
          <p style={{ color: '#6b4423', marginBottom: 0 }}>
            Vista de administrador - Todas las citas por fecha
          </p>
        </div>

        <div className="row g-4">
          {/* Calendario */}
          <div className="col-lg-8">
            <div className="card shadow-sm" style={{ borderRadius: '15px', border: 'none' }}>
              <div className="card-body p-4">
                {/* Controles del calendario */}
                <div className="d-flex justify-content-between align-items-center mb-3 pb-3" style={{ borderBottom: '2px solid #e8d5c4' }}>
                  <button
                    onClick={() => changeMonth(-1)}
                    className="btn"
                    style={{ 
                      backgroundColor: '#6b4423',
                      color: 'white',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '10px 20px',
                      fontWeight: '600'
                    }}
                  >
                    <i className="bi bi-chevron-left me-2"></i>
                    Anterior
                  </button>
                  
                  <div className="text-center flex-grow-1">
                    <h2 style={{ 
                      color: '#2c1810', 
                      textTransform: 'capitalize', 
                      margin: 0,
                      fontWeight: '700',
                      fontSize: '2rem'
                    }}>
                      {monthName}
                    </h2>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      onClick={goToToday}
                      className="btn"
                      style={{
                        backgroundColor: '#d4b5a0',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '10px 15px',
                        fontWeight: '600'
                      }}
                    >
                      <i className="bi bi-calendar-check me-1"></i>
                      Hoy
                    </button>
                    <button
                      onClick={() => changeMonth(1)}
                      className="btn"
                      style={{ 
                        backgroundColor: '#6b4423',
                        color: 'white',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '10px 20px',
                        fontWeight: '600'
                      }}
                    >
                      Siguiente
                      <i className="bi bi-chevron-right ms-2"></i>
                    </button>
                  </div>
                </div>

                {/* Días de la semana */}
                <div className="row g-0 mb-2 text-center" style={{ 
                  fontWeight: '700', 
                  color: '#6b4423',
                  fontSize: '1rem',
                  padding: '10px 0',
                  backgroundColor: '#f5ebe0',
                  borderRadius: '8px'
                }}>
                  <div className="col">Domingo</div>
                  <div className="col">Lunes</div>
                  <div className="col">Martes</div>
                  <div className="col">Miércoles</div>
                  <div className="col">Jueves</div>
                  <div className="col">Viernes</div>
                  <div className="col">Sábado</div>
                </div>

                {/* Grid del calendario */}
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: '0'
                }}>
                  {renderCalendarDays()}
                </div>

                {/* Leyenda */}
                <div className="mt-4 pt-3" style={{ borderTop: '2px solid #e8d5c4' }}>
                  <small style={{ color: '#6b4423', fontWeight: '600' }}>Leyenda de Estados:</small>
                  <div className="d-flex gap-3 mt-2 flex-wrap">
                    <div className="d-flex align-items-center gap-1">
                      <div style={{ width: '15px', height: '15px', backgroundColor: '#ffc107', borderRadius: '3px' }}></div>
                      <small style={{ color: '#6b4423' }}>Pendiente</small>
                    </div>
                    <div className="d-flex align-items-center gap-1">
                      <div style={{ width: '15px', height: '15px', backgroundColor: '#17a2b8', borderRadius: '3px' }}></div>
                      <small style={{ color: '#6b4423' }}>Confirmada</small>
                    </div>
                    <div className="d-flex align-items-center gap-1">
                      <div style={{ width: '15px', height: '15px', backgroundColor: '#28a745', borderRadius: '3px' }}></div>
                      <small style={{ color: '#6b4423' }}>Completada</small>
                    </div>
                    <div className="d-flex align-items-center gap-1">
                      <div style={{ width: '15px', height: '15px', backgroundColor: '#dc3545', borderRadius: '3px' }}></div>
                      <small style={{ color: '#6b4423' }}>Cancelada</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Panel lateral - Citas del día seleccionado */}
          <div className="col-lg-4">
            <div className="card shadow-sm sticky-top" style={{ borderRadius: '15px', border: 'none', top: '20px' }}>
              <div className="card-body p-4">
                <h5 style={{ color: '#2c1810', marginBottom: '20px' }}>
                  <i className="bi bi-calendar-check me-2" style={{ color: '#6b4423' }}></i>
                  {selectedDate 
                    ? selectedDate.toLocaleDateString('es-CR', { 
                        weekday: 'long', 
                        day: 'numeric', 
                        month: 'long' 
                      })
                    : 'Selecciona un día'}
                </h5>

                {selectedDate ? (
                  selectedDayAppointments.length > 0 ? (
                    <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                      {selectedDayAppointments.map((apt) => (
                        <div
                          key={apt.appointmentId}
                          className="card mb-3 shadow-sm"
                          style={{ borderRadius: '10px', border: 'none' }}
                        >
                          <div
                            className="card-header"
                            style={{
                              backgroundColor: getStatusColor(apt.appointmentStatus),
                              color: 'white',
                              padding: '10px 15px',
                              fontSize: '0.9rem',
                              fontWeight: '600'
                            }}
                          >
                            {apt.appointmentStatus}
                          </div>
                          <div className="card-body p-3">
                            <div className="mb-2">
                              <i className="bi bi-clock me-2" style={{ color: '#6b4423' }}></i>
                              <strong style={{ color: '#2c1810' }}>
                                {formatTime(apt.startTime)} - {formatTime(apt.endTime)}
                              </strong>
                            </div>
                            <div className="mb-2">
                              <i className="bi bi-person me-2" style={{ color: '#6b4423' }}></i>
                              <span style={{ color: '#6b4423' }}>
                                {apt.client?.fullName || `Cliente #${apt.clientId}`}
                              </span>
                            </div>
                            {apt.services && apt.services.length > 0 && (
                              <div className="mb-2">
                                <i className="bi bi-scissors me-2" style={{ color: '#6b4423' }}></i>
                                <small style={{ color: '#6b4423' }}>
                                  {apt.services.map(s => s.serviceName).join(', ')}
                                </small>
                              </div>
                            )}
                            <div className="mt-2 pt-2" style={{ borderTop: '1px solid #e8d5c4' }}>
                              <strong style={{ color: '#6b4423' }}>
                                Total: ₡{apt.totalCost.toLocaleString()}
                              </strong>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-5">
                      <i className="bi bi-calendar-x" style={{ fontSize: '3rem', color: '#d4b5a0' }}></i>
                      <p className="mt-3 mb-0" style={{ color: '#6b4423' }}>
                        No hay citas para este día
                      </p>
                    </div>
                  )
                ) : (
                  <div className="text-center py-5">
                    <i className="bi bi-hand-index" style={{ fontSize: '3rem', color: '#d4b5a0' }}></i>
                    <p className="mt-3 mb-0" style={{ color: '#6b4423' }}>
                      Haz clic en un día del calendario para ver sus citas
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
      <Footer />
    </React.Fragment>
  );
}
