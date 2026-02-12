'use client';

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { AppointmentFormData, AppointmentCreateDto, AppointmentProductCreateDto } from "@/models/Appointment";
import { Service } from "@/models/Service";
import { Product } from "@/models/Product";
import { AppointmentService } from "@/services/appointment.service";
import { ServiceService } from "@/services/service.service";
import { ProductService } from "@/services/product.service";
import { AlertService } from '@/components/common/AlertService';
import { useSearchParams, useRouter } from 'next/navigation';
import 'bootstrap/dist/css/bootstrap.min.css';

interface AppointmentFormProps {
  onSuccess?: () => void;
}

export default function AppointmentForm({ onSuccess }: AppointmentFormProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const editId = searchParams?.get('edit');
  const isEditMode = !!editId;
  const [loggedUserId, setLoggedUserId] = useState<number | null>(null);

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
  const [loadingData, setLoadingData] = useState(isEditMode);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<{ productId: number; quantity: number }[]>([]);
  
  const [errors, setErrors] = useState({
    fullName: '',
    phone: '',
    email: ''
  });
  
  const [touched, setTouched] = useState<{[key: string]: boolean}>({});
  
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatLocalDateTime = (d: Date) => {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };

  const generateTimeSlots = (startHour: number, endHour: number) => {
    const slots: string[] = [];
    for (let hour = startHour; hour <= endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        if (hour === endHour && minute > 0) break;
        const timeString = `${pad(hour)}:${pad(minute)}`;
        slots.push(timeString);
      }
    }
    return slots;
  };

  const getAvailableTimeSlots = () => {
    if (!formData.date) return [];
    const selectedDate = new Date(formData.date + 'T00:00:00');
    const dayOfWeek = selectedDate.getDay();
    
    // Sábado 8AM a 5PM
    if (dayOfWeek === 6) {
      return generateTimeSlots(8, 17); 
    }
    // Lunes a Viernes 8AM a 6PM
    return generateTimeSlots(8, 18); 
  };

  // Obtener hora límite según el día
  const getClosingTime = (date: string) => {
    const selectedDate = new Date(date + 'T00:00:00');
    const dayOfWeek = selectedDate.getDay();
    return dayOfWeek === 6 ? 17 : 18;
  };

  // No exceda el horario de cierre
  const validateAppointmentTime = () => {
    if (!formData.date || !formData.time) return { valid: false, message: 'Fecha y hora son requeridos' };
    
    const [hours, minutes] = formData.time.split(':').map(Number);
    const totalDuration = getTotalDuration();
    const endTimeMinutes = hours * 60 + minutes + totalDuration;
    const closingHour = getClosingTime(formData.date);
    const closingTimeMinutes = closingHour * 60;
    
    if (endTimeMinutes > closingTimeMinutes) {
      const closingTimeStr = closingHour === 17 ? '5:00 PM' : '6:00 PM';
      return {
        valid: false,
        message: `La cita terminaría después del horario de cierre (${closingTimeStr}). Por favor selecciona un horario más temprano o reduce los servicios.`
      };
    }
    
    return { valid: true, message: '' };
  };

  

  useEffect(() => {
    loadServices();
    loadProducts();
    
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      setLoggedUserId(user.id);
      
      if (!isEditMode) {
        setFormData(prev => ({
          ...prev,
          fullName: user.name || '',
          email: user.email || '',
          phone: user.phone || ''
        }));
      }
    }
    
    if (isEditMode && editId) {
      loadAppointmentData(parseInt(editId));
    }
  }, []);
  useEffect(() => {
    if (!isEditMode && services.length > 0) {
      const preselectedServiceId = localStorage.getItem('preselectedService');
      if (preselectedServiceId) {
        const serviceId = parseInt(preselectedServiceId);
        const service = services.find(s => s.serviceId === serviceId);
        if (service && !selectedServices.some(s => s.serviceId === serviceId)) {
          setSelectedServices([service]);
          setCurrentServiceId(null);
        }
        localStorage.removeItem('preselectedService');
      }
    }
  }, [services, isEditMode]);

  const loadAppointmentData = async (appointmentId: number) => {
    try {
      setLoadingData(true);
      const appointment = await AppointmentService.getAppointmentById(appointmentId);
      console.log('Datos de cita cargados:', appointment);

      if (appointment.client) {
        setFormData(prev => ({
          ...prev,
          fullName: appointment.client?.fullName || '',
          phone: appointment.client?.phone || '',
          email: appointment.client?.email || ''
        }));
      }

      
      const appointmentDate = new Date(appointment.appointmentDate);
      const formattedDate = appointmentDate.toISOString().split('T')[0];
      
      const startTime = new Date(appointment.startTime);
      const formattedTime = `${pad(startTime.getHours())}:${pad(startTime.getMinutes())}`;

      setFormData(prev => ({
        ...prev,
        date: formattedDate,
        time: formattedTime
      }));

      if (appointment.services && appointment.services.length > 0) {
        await loadServices();
      }

      if (appointment.products && appointment.products.length > 0) {
        setSelectedProducts(appointment.products.map(p => ({ 
          productId: p.productId, 
          quantity: p.quantity || 1 
        })));
        
        // Cargar los detalles completos de los productos de la cita (incluyendo desactivados)
        const appointmentProductIds = appointment.products.map(p => p.productId);
        const appointmentProductDetails = await Promise.all(
          appointmentProductIds.map(async (productId) => {
            try {
              return await ProductService.getProductById(productId);
            } catch (error) {
              console.error(`Error al cargar producto ${productId}:`, error);
              return null;
            }
          })
        );
        
        // Filtrar productos que se cargaron exitosamente
        const validAppointmentProducts = appointmentProductDetails.filter(p => p !== null) as Product[];
        
        // Agregar los productos de la cita a la lista de productos usando un Map para evitar duplicados
        setProducts(prevProducts => {
          const productsMap = new Map(prevProducts.map(p => [p.productId, p]));
          validAppointmentProducts.forEach(p => {
            if (!productsMap.has(p.productId)) {
              productsMap.set(p.productId, p);
            }
          });
          return Array.from(productsMap.values());
        });
      }

      if (appointment.hairLengthOption) {
        setHairLength(appointment.hairLengthOption);
      }

      setLoadingData(false);
    } catch (error) {
      console.error('Error al cargar datos de la cita:', error);
      AlertService.error('Error al cargar los datos de la cita');
      setLoadingData(false);
    }
  };

  const loadServices = async () => {
    try {
      const data = await ServiceService.getAllServices(true);
      setServices(data);
      return data;
    } catch (error) {
      AlertService.error('Error al cargar los servicios');
      console.error(error);
      return [];
    }
  };

  useEffect(() => {
    if (isEditMode && editId && services.length > 0 && selectedServices.length === 0) {
      loadSelectedServicesForEdit(parseInt(editId));
    }
  }, [services, isEditMode, editId]);

  const loadSelectedServicesForEdit = async (appointmentId: number) => {
    try {
      const appointment = await AppointmentService.getAppointmentById(appointmentId);
      if (appointment.services && appointment.services.length > 0) {
        const servicesWithDetails = appointment.services.map(appointmentService => {
          const serviceDetail = services.find(s => s.serviceId === appointmentService.serviceId);
          return {
            ...serviceDetail,
            serviceId: appointmentService.serviceId,
            serviceName: appointmentService.serviceName,
            price: appointmentService.servicePrice
          } as Service;
        }).filter(s => s);

        setSelectedServices(servicesWithDetails);
      }
    } catch (error) {
      console.error('Error al cargar servicios de la cita:', error);
    }
  };

  const loadProducts = async () => {
    try {
      const data = await ProductService.getAllProducts(true);
      setProducts(data);
    } catch (error) {
      console.error('Error al cargar productos:', error);
      AlertService.error('No se pudieron cargar los productos');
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
    return hairLength * 10; 
  };

  const getHairLengthDuration = () => {
    return getHairLengthDurationPerService() * getHairServiceCount();
  };

  const getProductsCost = () => {
    return selectedProducts.reduce((total, item) => {
      const product = products.find(p => p.productId === item.productId);
      return total + (product?.price || 0) * item.quantity;
    }, 0);
  };

  const getTotalCost = () => {
    const servicesCost = selectedServices.reduce((total, service) => total + (service.price || 0), 0);
    return servicesCost + getHairLengthCost() + getProductsCost();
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

  const toggleProductSelection = (productId: number) => {
    const existingProduct = selectedProducts.find(p => p.productId === productId);
    if (existingProduct) {
      // Eliminar TODAS las entradas del mismo producto
      setSelectedProducts(selectedProducts.filter(p => p.productId !== productId));
    } else {
      setSelectedProducts([...selectedProducts, { productId, quantity: 1 }]);
    }
  };

  const updateProductQuantity = (productId: number, newQuantity: number) => {
    if (newQuantity < 1) {
      // Si la cantidad es menor a 1, eliminar todas las entradas del producto
      setSelectedProducts(selectedProducts.filter(p => p.productId !== productId));
      return;
    }
    
    // Actualizar: mantener solo una entrada con la cantidad correcta
    const otherProducts = selectedProducts.filter(p => p.productId !== productId);
    setSelectedProducts([...otherProducts, { productId, quantity: newQuantity }]);
  };

  const validateFullName = (name: string) => {
    if (!name.trim()) {
      return 'El nombre es requerido';
    }
    if (name.trim().length < 3) {
      return 'El nombre debe tener al menos 3 caracteres';
    }
    return '';
  };

  const validatePhone = (phone: string) => {
    if (!phone) {
      return 'El teléfono es requerido';
    }
    const phoneNumbers = phone.replace(/\D/g, '');
    if (phoneNumbers.length !== 8) {
      return 'El teléfono debe tener 8 dígitos';
    }
    return '';
  };

  const validateEmail = (email: string) => {
    if (!email) {
      return 'El correo es requerido';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return 'El formato del correo es incorrecto';
    }
    return '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!formData.date || !formData.time) {
      setTouched({
        date: true,
        time: true,
        services: true
      });
      AlertService.error('Por favor selecciona fecha y hora');
      return;
    }

    if (selectedServices.length === 0) {
      setTouched(prev => ({ ...prev, services: true }));
      AlertService.error('Debes seleccionar al menos un servicio');
      return;
    }

    if (hasHairService() && !hairLength) {
      AlertService.error('Por favor selecciona el largo de tu cabello');
      return;
    }

    const timeValidation = validateAppointmentTime();
    if (!timeValidation.valid) {
      AlertService.error(timeValidation.message);
      return;
    }

    setLoading(true);

    try {
      const appointmentDateTime = new Date(`${formData.date}T${formData.time}:00`);

      const totalDurationMinutes = getTotalDuration();
      const endDateTime = new Date(appointmentDateTime.getTime() + totalDurationMinutes * 60000);

      console.log('selectedProducts:', selectedProducts);
      
      const productsForBackend: any[] = selectedProducts.map(item => ({
        ProductId: item.productId,
        Quantity: item.quantity
      }));

      console.log('Productos a enviar con cantidad:', productsForBackend);
      console.log('JSON de productos:', JSON.stringify(productsForBackend));

      const dto: any = {
        appointmentDate: formData.date,
        startTime: formatLocalDateTime(appointmentDateTime),
        endTime: formatLocalDateTime(endDateTime),
        appointmentStatus: 'Pendiente',
        clientId: loggedUserId || 1,
        services: selectedServices.map(s => ({ ServiceId: s.serviceId! })),
        products: productsForBackend,
        hairLengthOption: hasHairService() ? hairLength : null
      };

      console.log('DTO completo a enviar:', JSON.stringify(dto, null, 2));

      const totalCost = getTotalCost();
      
      const dtoPascalCase: any = {
        AppointmentDate: dto.appointmentDate,
        StartTime: dto.startTime,
        EndTime: dto.endTime,
        AppointmentStatus: dto.appointmentStatus,
        ClientId: dto.clientId,
        Services: dto.services,
        Products: productsForBackend,
        HairLengthOption: dto.hairLengthOption,
        TotalCost: totalCost
      };

      console.log('DTO con PascalCase completo:', JSON.stringify(dtoPascalCase, null, 2));

      if (isEditMode && editId) {
        await AppointmentService.updateAppointment(parseInt(editId), dtoPascalCase);
        AlertService.success('¡Cita actualizada exitosamente!');
        
        const userStr = localStorage.getItem('user');
        const user = userStr ? JSON.parse(userStr) : null;
        const userRole = user?.role || 'CLIENT';
        
        if (userRole === 'EMPLOYEE') {
          router.push('/appointment/list/employee');
        } else {
          router.push('/appointment/list/client');
        }
      } else {
        await AppointmentService.createAppointment(dtoPascalCase);
        AlertService.success('¡Cita creada exitosamente!');
        
        const userStr = localStorage.getItem('user');
        const user = userStr ? JSON.parse(userStr) : null;
        const userRole = user?.role || 'CLIENT';
        
        if (userRole === 'EMPLOYEE') {
          router.push('/appointment/list/employee');
        } else {
          router.push('/appointment/list/client');
        }
      }
    } catch (error: any) {
      AlertService.error(error.message || `Error al ${isEditMode ? 'actualizar' : 'crear'} la cita`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid p-0" style={{ backgroundColor: '#f5ebe0', minHeight: '100vh', paddingTop: '80px', position: 'relative' }}>
      {isEditMode && (
        <button
          type="button"
          className="btn"
          onClick={async () => {
            const confirmed = await AlertService.confirm(
              '¿Volver atrás?',
              'Los cambios no guardados se perderán. ¿Estás seguro de que deseas volver?',
              'Sí, volver',
              'Cancelar'
            );
            if (confirmed) {
              const userStr = localStorage.getItem('user');
              const user = userStr ? JSON.parse(userStr) : null;
              const userRole = user?.role || 'CLIENT';
              
              if (userRole === 'EMPLOYEE') {
                router.push('/appointment/list/employee');
              } else {
                router.push('/appointment/list/client');
              }
            }
          }}
          style={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            backgroundColor: '#6c757d',
            color: 'white',
            padding: '10px 20px',
            borderRadius: '8px',
            fontSize: '0.95rem',
            fontWeight: '500',
            border: 'none',
            transition: 'all 0.3s ease',
            zIndex: 1000,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = '#5a6268';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = '#6c757d';
          }}
        >
          <i className="bi bi-arrow-left me-2"></i>
          Volver
        </button>
      )}
      {loadingData ? (
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
          <div className="spinner-border" style={{ color: '#6b4423' }} role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : (
      <div className="row g-0" style={{ alignItems: 'flex-start' }}>
      
        <div className="col-lg-3 p-4">
          <div className="sticky-top text-start" style={{ maxWidth: '400px', top: '100px', zIndex: 10 }}>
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
                {isEditMode ? 'EDITAR CITA' : 'RESERVA AHORA'}
              </span>
            </div>
            
            <h1 className="mb-3" style={{ 
              fontSize: '2.5rem', 
              fontWeight: '300',
              color: '#2c1810',
              lineHeight: '1.2'
            }}>
              {isEditMode ? 'Editar tu Cita' : 'Agenda tu Cita'}
            </h1>
            
            <p className="mb-4" style={{ 
              fontSize: '1rem', 
              color: '#6b4423',
              lineHeight: '1.6'
            }}>
              {isEditMode 
                ? 'Modifica los detalles de tu cita. Puedes cambiar los servicios, productos, fecha y hora.'
                : 'Reserva tu cita y déjanos transformar tu imagen. Nuestro equipo de profesionales está listo para ofrecerte la mejor experiencia en belleza.'}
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

        <div className="col-lg-3 p-3" style={{ backgroundColor: '#e8d5c4' }}>
          <div className="sticky-top" style={{ top: '100px', zIndex: 10 }}>
            <div className="text-center mb-3">
              <h5 style={{ 
                color: '#2c1810', 
                fontWeight: '600',
                fontSize: '1.2rem',
                marginBottom: '10px'
              }}>
                <i className="bi bi-bag-heart me-2"></i>
                Catálogo de Productos
              </h5>
              <p style={{ 
                fontSize: '0.85rem', 
                color: '#6b4423',
                lineHeight: '1.4',
                marginBottom: '0'
              }}>
                Si deseas, puedes apartar productos y estos estarán listos el día de tu cita
              </p>
            </div>

            <div style={{ 
              maxHeight: 'calc(100vh - 280px)', 
              overflowY: 'auto',
              paddingRight: '5px'
            }}>
              {products
                .filter(product => {
                  // Mostrar solo productos activos, EXCEPTO si ya están seleccionados en la cita
                  const isSelectedInAppointment = selectedProducts.some(sp => sp.productId === product.productId);
                  return product.isActive || isSelectedInAppointment;
                })
                .map(product => {
                // Agrupar todas las entradas del mismo producto y sumar cantidades
                const productEntries = selectedProducts.filter(p => p.productId === product.productId);
                const totalQuantity = productEntries.reduce((sum, p) => sum + p.quantity, 0);
                const isSelected = productEntries.length > 0;
                const selectedProduct = isSelected ? { productId: product.productId, quantity: totalQuantity } : null;
                const isInactive = !product.isActive;
                return (
                  <div 
                    key={product.productId}
                    className="card mb-3 shadow-sm"
                    style={{
                      borderRadius: '12px',
                      border: isSelected ? '2px solid #6b4423' : '1px solid #d4b5a0',
                      backgroundColor: isSelected ? '#fff8f0' : 'white',
                      opacity: isInactive ? 0.7 : 1,
                      transition: 'all 0.3s ease'
                    }}
                  >
                    <div className="card-body p-2">
                      <div className="d-flex gap-2">
                        <img 
                          src={product.imageUrl} 
                          alt={product.productName}
                          style={{
                            width: '70px',
                            height: '70px',
                            objectFit: 'cover',
                            borderRadius: '8px',
                            filter: isInactive ? 'grayscale(50%)' : 'none'
                          }}
                        />
                        <div className="flex-grow-1 d-flex flex-column justify-content-between">
                          <div>
                            <h6 className="mb-1" style={{ 
                              fontSize: '0.85rem', 
                              fontWeight: '600',
                              color: '#2c1810',
                              lineHeight: '1.2'
                            }}>
                              {product.productName}
                            </h6>
                            <p className="mb-1" style={{ 
                              fontSize: '0.75rem', 
                              color: '#6b4423',
                              margin: 0,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden'
                            }}>
                              {product.productDescription}
                            </p>
                            <p className="mb-0" style={{ 
                              fontSize: '0.9rem', 
                              fontWeight: '700',
                              color: '#6b4423'
                            }}>
                              ₡{product.price.toLocaleString()}
                            </p>
                          </div>
                          
                          {isSelected ? (
                            <div className="d-flex align-items-center gap-2 mt-1">
                              <div className="d-flex align-items-center border rounded" style={{ backgroundColor: 'white' }}>
                                <button
                                  type="button"
                                  onClick={() => updateProductQuantity(product.productId!, selectedProduct!.quantity - 1)}
                                  className="btn btn-sm px-2 py-0"
                                  style={{ 
                                    color: '#6b4423',
                                    border: 'none',
                                    fontSize: '1.2rem'
                                  }}
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  value={selectedProduct!.quantity}
                                  onChange={(e) => {
                                    if (!isInactive) {
                                      const val = parseInt(e.target.value);
                                      if (val >= 1) updateProductQuantity(product.productId!, val);
                                    }
                                  }}
                                  disabled={isInactive}
                                  style={{
                                    width: '45px',
                                    textAlign: 'center',
                                    border: 'none',
                                    fontSize: '0.9rem',
                                    fontWeight: '600',
                                    backgroundColor: isInactive ? '#f0f0f0' : 'white',
                                    cursor: isInactive ? 'not-allowed' : 'text'
                                  }}
                                  min="1"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateProductQuantity(product.productId!, selectedProduct!.quantity + 1)}
                                  disabled={isInactive}
                                  className="btn btn-sm px-2 py-0"
                                  style={{ 
                                    color: isInactive ? '#ccc' : '#6b4423',
                                    border: 'none',
                                    fontSize: '1.2rem',
                                    cursor: isInactive ? 'not-allowed' : 'pointer'
                                  }}
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleProductSelection(product.productId!)}
                                className="btn btn-sm flex-grow-1"
                                style={{
                                  backgroundColor: '#dc3545',
                                  color: 'white',
                                  fontWeight: '600',
                                  fontSize: '0.75rem',
                                  padding: '4px 0',
                                  borderRadius: '6px',
                                  border: 'none'
                                }}
                              >
                                Quitar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleProductSelection(product.productId!)}
                              disabled={isInactive}
                              className="btn btn-sm w-100 mt-1"
                              style={{
                              backgroundColor: isInactive ? '#ccc' : '#6b4423',
                              color: 'white',
                              fontSize: '0.75rem',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: 'none',
                              fontWeight: '500',
                              cursor: isInactive ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <i className="bi bi-check-circle me-1"></i>
                            {isInactive ? 'No disponible' : 'Seleccionar'}
                          </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedProducts.length > 0 && (
              <div className="mt-3 p-2 text-center" style={{ 
                backgroundColor: '#6b4423', 
                borderRadius: '8px',
                color: 'white'
              }}>
                <small style={{ fontWeight: '600', fontSize: '0.85rem' }}>
                  <i className="bi bi-cart-check me-1"></i>
                  {selectedProducts.length} producto{selectedProducts.length > 1 ? 's' : ''} seleccionado{selectedProducts.length > 1 ? 's' : ''}
                </small>
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6 p-4">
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
                  <i className="bi bi-person-fill me-2"></i>
                  Nombre Completo
                  <span className="ms-2 badge bg-secondary" style={{ fontSize: '0.7rem' }}>No editable</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  name="fullName"
                  value={formData.fullName}
                  disabled
                  placeholder="Tu nombre"
                  style={{ 
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #e0e0e0',
                    backgroundColor: '#e9ecef',
                    cursor: 'not-allowed'
                  }}
                />
              </div>

              <div className="row mb-4">
                <div className="col-md-6 mb-3 mb-md-0">
                  <label className="form-label d-flex align-items-center" style={{ color: '#2c1810', fontWeight: '500' }}>
                    <i className="bi bi-telephone me-2"></i>
                    Teléfono
                    <span className="ms-2 badge bg-secondary" style={{ fontSize: '0.7rem' }}>No editable</span>
                  </label>
                  <input
                    type="tel"
                    className="form-control"
                    name="phone"
                    value={formData.phone}
                    disabled
                    placeholder="8888-8888"
                    maxLength={9}
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#e9ecef',
                      cursor: 'not-allowed'
                    }}
                  />
                  <small className="text-muted">Formato: 8888-8888</small>
                </div>
                <div className="col-md-6">
                  <label className="form-label d-flex align-items-center" style={{ color: '#2c1810', fontWeight: '500' }}>
                    <i className="bi bi-envelope me-2"></i>
                    Email
                    <span className="ms-2 badge bg-secondary" style={{ fontSize: '0.7rem' }}>No editable</span>
                  </label>
                  <input
                    type="email"
                    className="form-control"
                    name="email"
                    value={formData.email}
                    disabled
                    placeholder="tu@gmail.com"
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#e9ecef',
                      cursor: 'not-allowed'
                    }}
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
                    className={`form-control ${touched.date && !formData.date ? 'is-invalid' : ''} ${touched.date && formData.date ? 'is-valid' : ''}`}
                    name="date"
                    value={formData.date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      const selectedDate = new Date(e.target.value + 'T00:00:00');
                      if (selectedDate.getDay() === 0) {
                        AlertService.error('Los domingos no trabajamos. Por favor selecciona otro día.');
                        e.target.value = '';
                        return;
                      }
                      handleInputChange(e);
                      setFormData(prev => ({ ...prev, time: '' }));
                    }}
                    onBlur={() => setTouched(prev => ({ ...prev, date: true }))}
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#f8f9fa'
                    }}
                    onFocus={(e) => e.target.showPicker?.()}
                    required
                  />
                  {touched.date && !formData.date && (
                    <div className="invalid-feedback">La fecha es obligatoria</div>
                  )}
                </div>
                <div className="col-md-6">
                  <label className="form-label d-flex align-items-center" style={{ color: '#2c1810', fontWeight: '500' }}>
                    <i className="bi bi-clock me-2"></i>
                    Hora
                  </label>
                  <select
                    className={`form-select ${touched.time && !formData.time ? 'is-invalid' : ''} ${touched.time && formData.time ? 'is-valid' : ''}`}
                    name="time"
                    value={formData.time}
                    onChange={handleInputChange}
                    onBlur={() => setTouched(prev => ({ ...prev, time: true }))}
                    disabled={!formData.date}
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#f8f9fa'
                    }}
                    required
                  >
                    <option value="">Selecciona una hora</option>
                    {getAvailableTimeSlots().map(time => {
                      const [hour, minute] = time.split(':');
                      const hourNum = parseInt(hour);
                      const ampm = hourNum >= 12 ? 'PM' : 'AM';
                      const displayHour = hourNum > 12 ? hourNum - 12 : (hourNum === 0 ? 12 : hourNum);
                      return (
                        <option key={time} value={time}>
                          {displayHour}:{minute} {ampm}
                        </option>
                      );
                    })}
                  </select>
                  {touched.time && !formData.time && (
                    <div className="invalid-feedback">La hora es obligatoria</div>
                  )}
                  {formData.date && formData.time && getTotalDuration() > 0 && (
                    <small className="text-muted d-block mt-1">
                      Duración total: {getTotalDuration()} min
                      {(() => {
                        const [hours, minutes] = formData.time.split(':').map(Number);
                        const totalMinutes = hours * 60 + minutes + getTotalDuration();
                        const endHour = Math.floor(totalMinutes / 60);
                        const endMinute = totalMinutes % 60;
                        const ampm = endHour >= 12 ? 'PM' : 'AM';
                        const displayHour = endHour > 12 ? endHour - 12 : (endHour === 0 ? 12 : endHour);
                        return ` | Termina: ${displayHour}:${pad(endMinute)} ${ampm}`;
                      })()}
                    </small>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label" style={{ color: '#2c1810', fontWeight: '500' }}>
                  Servicios
                </label>
                <div className={`d-flex gap-2 ${touched.services && selectedServices.length === 0 ? 'is-invalid' : ''}`}>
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
                    onBlur={() => setTouched(prev => ({ ...prev, services: true }))}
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
                {touched.services && selectedServices.length === 0 && (
                  <div className="invalid-feedback d-block">Debes seleccionar al menos un servicio</div>
                )}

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

                      {selectedProducts.length > 0 && (
                        <div className="mb-3">
                          <p className="mb-2" style={{ color: '#6b4423', fontWeight: '600', fontSize: '0.9rem' }}>Productos Seleccionados:</p>
                          {(() => {
                            // Agrupar productos por productId y sumar cantidades
                            const groupedProducts = selectedProducts.reduce((acc, item) => {
                              const existing = acc.find(p => p.productId === item.productId);
                              if (existing) {
                                existing.quantity += item.quantity;
                              } else {
                                acc.push({ productId: item.productId, quantity: item.quantity });
                              }
                              return acc;
                            }, [] as { productId: number; quantity: number }[]);

                            return groupedProducts.map((item) => {
                              const product = products.find(p => p.productId === item.productId);
                              if (!product) return null;
                              return (
                                <div key={`product-desglose-${item.productId}`} className="d-flex justify-content-between mb-1" style={{ fontSize: '0.85rem' }}>
                                  <span style={{ color: '#2c1810' }}>
                                    {product.productName} x{item.quantity}
                                  </span>
                                  <span style={{ color: '#6b4423' }}>
                                    ₡{(product.price * item.quantity).toLocaleString()}
                                  </span>
                                </div>
                              );
                            });
                          })()}
                          <div className="d-flex justify-content-between mt-2 pt-2" style={{ borderTop: '1px solid #6b4423', fontWeight: '600', fontSize: '0.9rem' }}>
                            <span style={{ color: '#2c1810' }}>Subtotal Productos:</span>
                            <span style={{ color: '#6b4423' }}>
                              ₡{getProductsCost().toLocaleString()}
                            </span>
                          </div>
                        </div>
                      )}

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
                    {isEditMode ? 'Actualizando...' : 'Procesando...'}
                  </>
                ) : (
                  isEditMode ? 'Actualizar Cita' : 'Confirmar Cita'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

