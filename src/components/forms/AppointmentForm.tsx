'use client';

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { AppointmentFormData, AppointmentCreateDto } from "@/models/Appointment";
import { Service } from "@/models/Service";
import { AppointmentService } from "@/services/appointment.service";
import { ServiceService } from "@/services/service.service";
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface AppointmentFormProps {
  onSuccess?: () => void;
}

export default function AppointmentForm({ onSuccess }: AppointmentFormProps) {
  const [formData, setFormData] = useState<AppointmentFormData>({
    fullName: '',
    phone: '',
    email: '',
    date: '',
    time: '',
    serviceId: null,
    notes: ''
  });

  const [services, setServices] = useState<Service[]>([]);
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [currentServiceId, setCurrentServiceId] = useState<number | null>(null);
  const [hairLength, setHairLength] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatLocalDateTime = (d: Date) => {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };

  

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      const data = await ServiceService.getAllServices(true);
      setServices(data);
    } catch (error) {
      AlertService.error('Error al cargar los servicios');
      console.error(error);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'serviceId' ? (value ? parseInt(value) : null) : value
    }));
  };

  const addService = () => {
    if (!currentServiceId) {
      AlertService.error('Por favor selecciona un servicio');
      return;
    }
    
    const service = services.find(s => s.serviceId === currentServiceId);
    if (service && !selectedServices.find(s => s.serviceId === currentServiceId)) {
      setSelectedServices([...selectedServices, service]);
      setCurrentServiceId(null);
    } else if (selectedServices.find(s => s.serviceId === currentServiceId)) {
      AlertService.error('Este servicio ya está seleccionado');
    }
  };

  const removeService = (serviceId: number) => {
    setSelectedServices(selectedServices.filter(s => s.serviceId !== serviceId));
    // Si no quedan servicios de cabello, limpiar selección de largo
    const remainingServices = selectedServices.filter(s => s.serviceId !== serviceId);
    const hasHairService = remainingServices.some(s => s.serviceType?.toLowerCase() === 'cabello');
    if (!hasHairService) {
      setHairLength(null);
    }
  };

  const hasHairService = () => {
    return selectedServices.some(s => s.serviceType?.toLowerCase() === 'cabello');
  };

  const getHairServiceCount = () => {
    return selectedServices.filter(s => s.serviceType?.toLowerCase() === 'cabello').length;
  };

  const getHairLengthCostPerService = () => {
    if (!hairLength) return 0;
    const costs = [5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000];
    return costs[hairLength - 1] || 0;
  };

  const getHairLengthCost = () => {
    return getHairLengthCostPerService() * getHairServiceCount();
  };

  const getHairLengthDurationPerService = () => {
    if (!hairLength) return 0;
    return hairLength * 10; // Cada nivel suma 10 minutos
  };

  const getHairLengthDuration = () => {
    return getHairLengthDurationPerService() * getHairServiceCount();
  };

  const getTotalCost = () => {
    const servicesCost = selectedServices.reduce((total, service) => total + (service.price || 0), 0);
    return servicesCost + getHairLengthCost();
  };

  const getTotalDuration = () => {
    const servicesDuration = selectedServices.reduce((total, service) => total + (service.durationMinutes || 0), 0);
    return servicesDuration + getHairLengthDuration();
  };

  const moveServiceUp = (index: number) => {
    if (index > 0) {
      const newServices = [...selectedServices];
      [newServices[index - 1], newServices[index]] = [newServices[index], newServices[index - 1]];
      setSelectedServices(newServices);
    }
  };

  const moveServiceDown = (index: number) => {
    if (index < selectedServices.length - 1) {
      const newServices = [...selectedServices];
      [newServices[index], newServices[index + 1]] = [newServices[index + 1], newServices[index]];
      setSelectedServices(newServices);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Validaciones
    if (!formData.fullName || !formData.phone || !formData.email || 
        !formData.date || !formData.time) {
      AlertService.error('Por favor complete todos los campos obligatorios');
      return;
    }

    if (selectedServices.length === 0) {
      AlertService.error('Debes seleccionar al menos un servicio');
      return;
    }

    if (hasHairService() && !hairLength) {
      AlertService.error('Por favor selecciona el largo de tu cabello');
      return;
    }

    setLoading(true);

    try {
      const appointmentDateTime = new Date(`${formData.date}T${formData.time}:00`);

      const totalDurationMinutes = getTotalDuration();
      const endDateTime = new Date(appointmentDateTime.getTime() + totalDurationMinutes * 60000);

      const dto: AppointmentCreateDto = {
        appointmentDate: formData.date,
        startTime: formatLocalDateTime(appointmentDateTime),
        endTime: formatLocalDateTime(endDateTime),
        appointmentStatus: 'Pendiente',
        clientId: 1,
        services: selectedServices.map(s => ({ serviceId: s.serviceId! })),
        products: [],
        hairLengthOption: hasHairService() ? hairLength : null
      };

      const result = await AppointmentService.createAppointment(dto);
      
      AlertService.success(`¡Cita creada exitosamente!`);
      
      setFormData({
        fullName: '',
        phone: '',
        email: '',
        date: '',
        time: '',
        serviceId: null,
        notes: ''
      });
      setSelectedServices([]);
      setCurrentServiceId(null);
      setHairLength(null);

      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      AlertService.error(error.message || 'Error al crear la cita');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid p-0" style={{ backgroundColor: '#f5ebe0', minHeight: '100vh' }}>
      <div className="row g-0">
        <div className="col-lg-4 d-flex align-items-center justify-content-center p-4">
          <div className="text-start" style={{ maxWidth: '400px' }}>
            <div className="mb-3">
              <span 
                style={{ 
                  borderLeft: '4px solid #6b4423',
                  paddingLeft: '12px',
                  fontSize: '12px',
                  letterSpacing: '2px',
                  color: '#6b4423',
                  fontWeight: '500'
                }}
              >
                RESERVA AHORA
              </span>
            </div>
            
            <h1 className="mb-3" style={{ 
              fontSize: '2.5rem', 
              fontWeight: '300',
              color: '#2c1810',
              lineHeight: '1.2'
            }}>
              Agenda tu Cita
            </h1>
            
            <p className="mb-4" style={{ 
              fontSize: '1rem', 
              color: '#6b4423',
              lineHeight: '1.6'
            }}>
              Reserva tu cita y déjanos transformar tu imagen. Nuestro equipo 
              de profesionales está listo para ofrecerte la mejor experiencia en belleza.
            </p>

            <div className="mb-3 d-flex align-items-start">
              <div 
                className="d-flex align-items-center justify-content-center me-3"
                style={{
                  width: '45px',
                  height: '45px',
                  backgroundColor: '#e8d5c4',
                  borderRadius: '50%',
                  color: '#6b4423'
                }}
              >
                <i className="bi bi-calendar-event" style={{ fontSize: '1.3rem' }}></i>
              </div>
              <div>
                <h5 style={{ color: '#2c1810', fontWeight: '600', marginBottom: '6px', fontSize: '1rem' }}>
                  Horario de Atención
                </h5>
                <p style={{ color: '#6b4423', margin: 0, fontSize: '0.9rem' }}>
                  Lunes a Viernes: 8:00 AM - 6:00 PM
                </p>
                <p style={{ color: '#6b4423', margin: 0, fontSize: '0.9rem' }}>
                  Sábado: 8:00 AM - 5:00 PM
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-8 d-flex align-items-center justify-content-center p-4">
          <div 
            className="p-4 shadow-lg" 
            style={{ 
              backgroundColor: 'white', 
              borderRadius: '20px',
              width: '100%',
              maxWidth: '850px'
            }}
          >
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="form-label d-flex align-items-center" style={{ color: '#2c1810', fontWeight: '500' }}>
                  <i className="bi bi-person me-2"></i>
                  Nombre Completo
                </label>
                <input
                  type="text"
                  className="form-control"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="Tu nombre"
                  style={{ 
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #e0e0e0',
                    backgroundColor: '#f8f9fa'
                  }}
                  required
                />
              </div>

              <div className="row mb-4">
                <div className="col-md-6 mb-3 mb-md-0">
                  <label className="form-label d-flex align-items-center" style={{ color: '#2c1810', fontWeight: '500' }}>
                    <i className="bi bi-telephone me-2"></i>
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    className="form-control"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="(+506) 72039421"
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#f8f9fa'
                    }}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label d-flex align-items-center" style={{ color: '#2c1810', fontWeight: '500' }}>
                    <i className="bi bi-envelope me-2"></i>
                    Email
                  </label>
                  <input
                    type="email"
                    className="form-control"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="tu@gmail.com"
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#f8f9fa'
                    }}
                    required
                  />
                </div>
              </div>

              <div className="row mb-4">
                <div className="col-md-6 mb-3 mb-md-0">
                  <label className="form-label d-flex align-items-center" style={{ color: '#2c1810', fontWeight: '500' }}>
                    <i className="bi bi-calendar3 me-2"></i>
                    Fecha
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#f8f9fa'
                    }}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label d-flex align-items-center" style={{ color: '#2c1810', fontWeight: '500' }}>
                    <i className="bi bi-clock me-2"></i>
                    Hora
                  </label>
                  <input
                    type="time"
                    className="form-control"
                    name="time"
                    value={formData.time}
                    onChange={handleInputChange}
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#f8f9fa'
                    }}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label" style={{ color: '#2c1810', fontWeight: '500' }}>
                  Servicios
                </label>
                <div className="d-flex gap-2">
                  <select
                    className="form-select"
                    value={currentServiceId || ''}
                    onChange={(e) => setCurrentServiceId(e.target.value ? parseInt(e.target.value) : null)}
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#f8f9fa'
                    }}
                  >
                    <option value="">Selecciona un servicio</option>
                    {services.map(service => (
                      <option key={service.serviceId} value={service.serviceId}>
                        {service.serviceName} - {service.price} ({service.durationMinutes} min)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addService}
                    className="btn"
                    style={{
                      backgroundColor: '#6b4423',
                      color: 'white',
                      padding: '12px 20px',
                      borderRadius: '8px',
                      border: 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <i className="bi bi-plus-lg"></i> Agregar
                  </button>
                </div>

                {/* Lista de servicios seleccionados */}
                {selectedServices.length > 0 && (
                  <div className="mt-3" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                    <p className="text-muted small mb-3" style={{ fontWeight: '600' }}>Servicios seleccionados (en orden):</p>
                    <div className="row g-3">
                      {selectedServices.map((service, index) => (
                        <div className="col-md-6" key={`${service.serviceId}-${index}`}>
                          <div 
                            className="card h-100 shadow-sm"
                            style={{
                              borderRadius: '12px',
                              border: '2px solid #e8d5c4',
                              transition: 'all 0.3s ease'
                            }}
                          >
                            <div className="card-body p-3">
                              <div className="d-flex justify-content-between align-items-start mb-2">
                                <span className="badge" style={{ backgroundColor: '#6b4423', fontSize: '0.85rem' }}>
                                  #{index + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => removeService(service.serviceId!)}
                                  className="btn btn-sm p-0"
                                  style={{
                                    color: '#dc3545',
                                    border: 'none',
                                    background: 'none'
                                  }}
                                  title="Eliminar"
                                >
                                  <i className="bi bi-x-circle-fill" style={{ fontSize: '1.2rem' }}></i>
                                </button>
                              </div>
                              
                              <h6 className="card-title mb-2" style={{ color: '#2c1810', fontWeight: '600', fontSize: '1rem' }}>
                                {service.serviceName}
                              </h6>
                              
                              {service.serviceDescription && (
                                <p className="card-text small text-muted mb-2" style={{ fontSize: '0.85rem' }}>
                                  {service.serviceDescription.length > 50 
                                    ? service.serviceDescription.substring(0, 50) + '...' 
                                    : service.serviceDescription}
                                </p>
                              )}
                              
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <div>
                                  <div className="d-flex align-items-center gap-1">
                                    <i className="bi bi-cash" style={{ color: '#6b4423' }}></i>
                                    <strong style={{ color: '#6b4423', fontSize: '1.1rem' }}>₡{service.price.toLocaleString()}</strong>
                                  </div>
                                </div>
                                <div className="text-end">
                                  <div className="d-flex align-items-center gap-1">
                                    <i className="bi bi-clock" style={{ color: '#6b4423', fontSize: '0.9rem' }}></i>
                                    <small style={{ color: '#6b4423' }}>{service.durationMinutes} min</small>
                                  </div>
                                </div>
                              </div>
                              
                              {service.serviceType && (
                                <div className="mb-2">
                                  <span className="badge" style={{ backgroundColor: '#e8d5c4', color: '#6b4423', fontSize: '0.75rem' }}>
                                    {service.serviceType}
                                  </span>
                                </div>
                              )}
                              
                              <div className="d-flex gap-1 justify-content-center mt-2 pt-2" style={{ borderTop: '1px solid #e8d5c4' }}>
                                <button
                                  type="button"
                                  onClick={() => moveServiceUp(index)}
                                  disabled={index === 0}
                                  className="btn btn-sm flex-fill"
                                  style={{
                                    backgroundColor: index === 0 ? '#e0e0e0' : '#d4b5a0',
                                    color: 'white',
                                    border: 'none',
                                    padding: '6px',
                                    borderRadius: '6px',
                                    fontSize: '0.85rem'
                                  }}
                                  title="Mover arriba"
                                >
                                  <i className="bi bi-arrow-up"></i>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveServiceDown(index)}
                                  disabled={index === selectedServices.length - 1}
                                  className="btn btn-sm flex-fill"
                                  style={{
                                    backgroundColor: index === selectedServices.length - 1 ? '#e0e0e0' : '#d4b5a0',
                                    color: 'white',
                                    border: 'none',
                                    padding: '6px',
                                    borderRadius: '6px',
                                    fontSize: '0.85rem'
                                  }}
                                  title="Mover abajo"
                                >
                                  <i className="bi bi-arrow-down"></i>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 p-3" style={{ backgroundColor: '#e8d5c4', borderRadius: '12px' }}>
                      <h6 className="mb-3" style={{ color: '#2c1810', fontWeight: '700', borderBottom: '2px solid #6b4423', paddingBottom: '8px' }}>
                        <i className="bi bi-receipt me-2"></i>Desglose de Costos y Tiempo
                      </h6>
                      
                      {/* Desglose de servicios */}
                      <div className="mb-3">
                        <p className="mb-2" style={{ color: '#6b4423', fontWeight: '600', fontSize: '0.9rem' }}>Servicios Base:</p>
                        {selectedServices.map((service, index) => (
                          <div key={`desglose-${service.serviceId}-${index}`} className="d-flex justify-content-between mb-1" style={{ fontSize: '0.85rem' }}>
                            <span style={{ color: '#2c1810' }}>
                              {index + 1}. {service.serviceName}
                            </span>
                            <span style={{ color: '#6b4423' }}>
                              ₡{service.price.toLocaleString()} | {service.durationMinutes} min
                            </span>
                          </div>
                        ))}
                        <div className="d-flex justify-content-between mt-2 pt-2" style={{ borderTop: '1px solid #6b4423', fontWeight: '600', fontSize: '0.9rem' }}>
                          <span style={{ color: '#2c1810' }}>Subtotal Base:</span>
                          <span style={{ color: '#6b4423' }}>
                            ₡{selectedServices.reduce((total, s) => total + (s.price || 0), 0).toLocaleString()} | {selectedServices.reduce((total, s) => total + (s.durationMinutes || 0), 0)} min
                          </span>
                        </div>
                      </div>

                      {/* Desglose de largo de cabello */}
                      {hairLength && getHairServiceCount() > 0 && (
                        <div className="mb-3">
                          <p className="mb-2" style={{ color: '#6b4423', fontWeight: '600', fontSize: '0.9rem' }}>Costo Adicional por Largo de Pelo:</p>
                          {selectedServices
                            .filter(s => s.serviceType?.toLowerCase() === 'cabello')
                            .map((service, index) => (
                              <div key={`extra-${service.serviceId}-${index}`} className="d-flex justify-content-between mb-1" style={{ fontSize: '0.85rem' }}>
                                <span style={{ color: '#2c1810' }}>
                                  {service.serviceName} (Opción {hairLength})
                                </span>
                                <span style={{ color: '#6b4423' }}>
                                  +₡{getHairLengthCostPerService().toLocaleString()} | +{getHairLengthDurationPerService()} min
                                </span>
                              </div>
                            ))
                          }
                          <div className="d-flex justify-content-between mt-2 pt-2" style={{ borderTop: '1px solid #6b4423', fontWeight: '600', fontSize: '0.9rem' }}>
                            <span style={{ color: '#2c1810' }}>Subtotal Largo ({getHairServiceCount()} servicio{getHairServiceCount() > 1 ? 's' : ''}):</span>
                            <span style={{ color: '#6b4423' }}>
                              +₡{getHairLengthCost().toLocaleString()} | +{getHairLengthDuration()} min
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Total final */}
                      <div className="mt-3 pt-3" style={{ borderTop: '3px solid #6b4423' }}>
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <h5 className="mb-0" style={{ color: '#2c1810', fontWeight: '700' }}>TOTAL FINAL:</h5>
                          </div>
                          <div className="text-end">
                            <div style={{ color: '#6b4423', fontWeight: '700', fontSize: '1.3rem' }}>
                              ₡{getTotalCost().toLocaleString()}
                            </div>
                            <div style={{ color: '#6b4423', fontWeight: '600', fontSize: '1rem' }}>
                              {getTotalDuration()} minutos
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Selector de largo de cabello */}
              {hasHairService() && (
                <div className="mb-4">
                  <label className="form-label" style={{ color: '#2c1810', fontWeight: '500', marginBottom: '15px' }}>
                    Selecciona el Largo de tu Pelo <span style={{ color: '#dc3545' }}>*</span>
                  </label>
                  <div className="d-flex gap-3 align-items-start">
                    
                    <div style={{ flex: '0 0 200px' }}>
                      <img 
                        src="/largoPelo.png" 
                        alt="Largo de pelo" 
                        style={{ 
                          width: '100%', 
                          height: 'auto',
                          borderRadius: '12px',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                        }}
                      />
                    </div>
                    
                    {/* Opciones del largo del pelo*/}
                    <div style={{ flex: '1', maxHeight: '500px', overflowY: 'auto' }}>
                      {[
                        { value: 1, label: 'Corto', cost: 5000 },
                        { value: 2, label: 'Largo al mentón', cost: 10000 },
                        { value: 3, label: 'A la altura del hombro', cost: 15000 },
                        { value: 4, label: 'A la altura de la axila', cost: 20000 },
                        { value: 5, label: 'A la mitad de la espalda', cost: 25000 },
                        { value: 6, label: 'A la altura de la cintura', cost: 30000 },
                        { value: 7, label: 'A la altura del coxis', cost: 35000 },
                        { value: 8, label: 'A la altura de los glúteos', cost: 40000 },
                        { value: 9, label: 'Debajo de los glúteos', cost: 45000 }
                      ].map((option) => (
                        <div 
                          key={option.value}
                          onClick={() => setHairLength(option.value)}
                          className="cursor-pointer mb-2"
                          style={{
                            cursor: 'pointer',
                            padding: '12px 15px',
                            borderRadius: '8px',
                            backgroundColor: hairLength === option.value ? '#d4b5a0' : '#f8f9fa',
                            border: hairLength === option.value ? '2px solid #6b4423' : '1px solid #e0e0e0',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseEnter={(e) => {
                            if (hairLength !== option.value) {
                              e.currentTarget.style.backgroundColor = '#e8d5c4';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (hairLength !== option.value) {
                              e.currentTarget.style.backgroundColor = '#f8f9fa';
                            }
                          }}
                        >
                          <div className="d-flex align-items-center justify-content-between">
                            <span style={{ 
                              fontWeight: hairLength === option.value ? '600' : '500',
                              color: '#2c1810',
                              fontSize: '0.9rem'
                            }}>
                              {option.value}. {option.label}
                            </span>
                            <span style={{ 
                              fontWeight: '600',
                              color: '#6b4423',
                              fontSize: '0.9rem'
                            }}>
                              +₡{option.cost.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {hairLength && (
                    <div className="mt-3 p-3 text-center" style={{ 
                      backgroundColor: '#e8d5c4', 
                      borderRadius: '8px',
                      border: '2px solid #6b4423'
                    }}>
                      <small style={{ color: '#2c1810', fontWeight: '600', fontSize: '0.95rem' }}>
                        <i className="bi bi-check-circle-fill me-2" style={{ color: '#6b4423' }}></i>
                        Largo seleccionado: Opción {hairLength} - Costo adicional: ₡{getHairLengthCost().toLocaleString()}
                      </small>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="btn w-100"
                disabled={loading}
                style={{
                  backgroundColor: '#d4b5a0',
                  color: 'white',
                  padding: '15px',
                  borderRadius: '10px',
                  fontSize: '1.1rem',
                  fontWeight: '500',
                  border: 'none',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor = '#c5a590';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = '#d4b5a0';
                }}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Procesando...
                  </>
                ) : (
                  'Confirmar Cita'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

