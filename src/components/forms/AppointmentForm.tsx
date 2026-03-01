'use client';

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { AppointmentFormData, AppointmentCreateDto, AppointmentProductCreateDto } from "@/models/Appointment";
import { Service } from "@/models/Service";
import { Product } from "@/models/Product";
import { Inventory } from "@/models/Inventory";
import { AppointmentService } from "@/services/appointment.service";
import { ServiceService } from "@/services/service.service";
import { ProductService } from "@/services/product.service";
import { InventoryService } from "@/services/inventory.service";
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
  const [originalAppointmentStatus, setOriginalAppointmentStatus] = useState<string | null>(null);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [inventories, setInventories] = useState<Inventory[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<{ productId: number; quantity: number }[]>([]);
  
  const [errors, setErrors] = useState({
    fullName: '',
    phone: '',
    email: ''
  });
  
  const [touched, setTouched] = useState<{[key: string]: boolean}>({});
  
  const [timeConflicts, setTimeConflicts] = useState<{ serviceName: string; serviceId: number }[]>([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [validatingNextStep, setValidatingNextStep] = useState(false);
  
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;
  
  const pad = (n: number) => String(n).padStart(2, '0');
  const formatLocalDateTime = (d: Date) => {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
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
    
    if (dayOfWeek === 6) {
      return generateTimeSlots(8, 17); 
    }
    return generateTimeSlots(8, 18); 
  };

  const getClosingTime = (date: string) => {
    const selectedDate = new Date(date + 'T00:00:00');
    const dayOfWeek = selectedDate.getDay();
    return dayOfWeek === 6 ? 17 : 18;
  };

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
      // console.log('Datos de cita cargados:', appointment);

      setOriginalAppointmentStatus(appointment.appointmentStatus || null);

      if (appointment.client) {
        setFormData(prev => ({
          ...prev,
          fullName: appointment.client?.name || '',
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
        
        const validAppointmentProducts = appointmentProductDetails.filter(p => p !== null) as Product[];
        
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

  useEffect(() => {
    const validateTimeSlot = async () => {
      if (!formData.date || !formData.time || selectedServices.length === 0) {
        setTimeConflicts([]);
        return;
      }

      setCheckingAvailability(true);
      
      try {
        const appointmentDateTime = new Date(`${formData.date}T${formData.time}:00`);
        const totalDurationMinutes = getTotalDuration();
        const endDateTime = new Date(appointmentDateTime.getTime() + totalDurationMinutes * 60000);
        
        const serviceIds = selectedServices.map(s => s.serviceId!);
        const excludeAppointmentId = isEditMode && editId ? parseInt(editId) : undefined;
        
        const result = await AppointmentService.checkTimeSlotAvailability(
          formatLocalDateTime(appointmentDateTime),
          formatLocalDateTime(endDateTime),
          serviceIds,
          excludeAppointmentId
        );
        
        if (!result.available && result.conflicts) {
          setTimeConflicts(result.conflicts);
        } else {
          setTimeConflicts([]);
        }
      } catch (error) {
        console.error('Error al validar disponibilidad:', error);
        setTimeConflicts([]);
      } finally {
        setCheckingAvailability(false);
      }
    };

    const timeoutId = setTimeout(validateTimeSlot, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.date, formData.time, selectedServices, isEditMode, editId]);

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
      const [productsData, inventoriesData] = await Promise.all([
        ProductService.getAllProducts(true),
        InventoryService.getAllActive()
      ]);
      setProducts(productsData);
      setInventories(inventoriesData);
    } catch (error) {
      AlertService.error('Error', 'No se pudieron cargar los productos');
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
      setSelectedProducts(selectedProducts.filter(p => p.productId !== productId));
    } else {
      const inventory = inventories.find(inv => inv.productId === productId);
      if (!inventory || inventory.quantity <= 0) {
        AlertService.error('Sin stock', 'Este producto no tiene stock disponible');
        return;
      }
      setSelectedProducts([...selectedProducts, { productId, quantity: 1 }]);
    }
  };

  const updateProductQuantity = (productId: number, newQuantity: number) => {
    if (newQuantity < 1) {
      setSelectedProducts(selectedProducts.filter(p => p.productId !== productId));
      return;
    }
    
    const inventory = inventories.find(inv => inv.productId === productId);
    if (inventory && newQuantity > inventory.quantity) {
      AlertService.error(
        'Stock insuficiente', 
        `No hay suficiente stock del producto en tienda. Stock disponible: ${inventory.quantity}. Selecciona una cantidad menor.`
      );
      return;
    }
    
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

  const validateStep1 = () => {
    if (!formData.date || !formData.time) {
      setTouched({
        date: true,
        time: true,
        services: true
      });
      AlertService.error('Por favor completa la fecha y hora');
      return false;
    }

    if (selectedServices.length === 0) {
      setTouched(prev => ({ ...prev, services: true }));
      AlertService.error('Debes seleccionar al menos un servicio');
      return false;
    }

    if (timeConflicts.length > 0) {
      const conflictList = timeConflicts.map(c => c.serviceName).join(', ');
      AlertService.error(
        `Los siguientes servicios no están disponibles en el horario seleccionado: ${conflictList}. Por favor elige otro horario o servicios diferentes.`
      );
      return false;
    }

    const timeValidation = validateAppointmentTime();
    if (!timeValidation.valid) {
      AlertService.error(timeValidation.message);
      return false;
    }

    return true;
  };

  const validateStep2 = () => {
    if (hasHairService() && !hairLength) {
      AlertService.error('Por favor selecciona el largo de tu cabello');
      return false;
    }
    return true;
  };

  const nextStep = async () => {
    if (currentStep === 1) {
      if (!validateStep1()) {
        return;
      }
      
      setValidatingNextStep(true);
      
      try {
        const appointmentDateTime = new Date(`${formData.date}T${formData.time}:00`);
        const totalDurationMinutes = getTotalDuration();
        const endDateTime = new Date(appointmentDateTime.getTime() + totalDurationMinutes * 60000);
        const serviceIds = selectedServices.map(s => s.serviceId!);
        const excludeAppointmentId = isEditMode && editId ? parseInt(editId) : undefined;
        
        // console.log('Verificando disponibilidad antes de avanzar al paso 2...');
        const result = await AppointmentService.checkTimeSlotAvailability(
          formatLocalDateTime(appointmentDateTime),
          formatLocalDateTime(endDateTime),
          serviceIds,
          excludeAppointmentId
        );
        
        if (!result.available && result.conflicts) {
          const conflictList = result.conflicts.map(c => c.serviceName).join(', ');
          setValidatingNextStep(false);
          AlertService.error(
            `Los siguientes servicios no están disponibles en el horario seleccionado: ${conflictList}. Por favor elige otro horario o servicios diferentes.`
          );
          return;
        }
        
        setValidatingNextStep(false);
      } catch (error) {
        console.error('Error al validar disponibilidad:', error);
        setValidatingNextStep(false);
        AlertService.error('Error al validar disponibilidad. Intenta nuevamente.');
        return;
      }
    }
    if (currentStep === 2 && !validateStep2()) {
      return;
    }
    if (currentStep === 3) {
      console.log('Validando disponibilidad antes de mostrar resumen (paso 4)...');
      
      if (!formData.date || !formData.time || selectedServices.length === 0) {
        console.warn('Faltan datos para validar');
        return;
      }
      
      setValidatingNextStep(true);
      
      try {
        const appointmentDateTime = new Date(`${formData.date}T${formData.time}:00`);
        const totalDurationMinutes = getTotalDuration();
        const endDateTime = new Date(appointmentDateTime.getTime() + totalDurationMinutes * 60000);
        const serviceIds = selectedServices.map(s => s.serviceId!);
        const excludeAppointmentId = isEditMode && editId ? parseInt(editId) : undefined;
        
        console.log('Verificando disponibilidad...');
        const result = await AppointmentService.checkTimeSlotAvailability(
          formatLocalDateTime(appointmentDateTime),
          formatLocalDateTime(endDateTime),
          serviceIds,
          excludeAppointmentId
        );
        
        console.log('Resultado validación:', result);
        
        if (!result.available && result.conflicts) {
          const conflictList = result.conflicts.map(c => c.serviceName).join(', ');
          console.warn('CONFLICTOS ENCONTRADOS AL PASAR A PASO 4:', conflictList);
          setValidatingNextStep(false);
          AlertService.error(
            `Los siguientes servicios no están disponibles en el horario seleccionado: ${conflictList}. Por favor elige otro horario o servicios diferentes.`
          );
          console.log('🔙 Devolviendo al paso 1');
          setCurrentStep(1);
          return;
        }
        
        console.log('Sin conflictos, mostrando paso 4');
        setValidatingNextStep(false);
      } catch (error) {
        console.error('Error al validar:', error);
        setValidatingNextStep(false);
        AlertService.error('Error al validar disponibilidad. Intenta nuevamente.');
        return;
      }
    }
    
    if (currentStep < totalSteps) {
      console.log(`Avanzando del paso ${currentStep} al paso ${currentStep + 1}`);
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const goToStep = async (step: number) => {
    if (step === currentStep) return;
    
    if (step > currentStep) {
      if (currentStep === 1 && step > 1) {
        if (!validateStep1()) return;
        
        setValidatingNextStep(true);
        try {
          const appointmentDateTime = new Date(`${formData.date}T${formData.time}:00`);
          const totalDurationMinutes = getTotalDuration();
          const endDateTime = new Date(appointmentDateTime.getTime() + totalDurationMinutes * 60000);
          const serviceIds = selectedServices.map(s => s.serviceId!);
          const excludeAppointmentId = isEditMode && editId ? parseInt(editId) : undefined;
          
          const result = await AppointmentService.checkTimeSlotAvailability(
            formatLocalDateTime(appointmentDateTime),
            formatLocalDateTime(endDateTime),
            serviceIds,
            excludeAppointmentId
          );
          
          if (!result.available && result.conflicts) {
            const conflictList = result.conflicts.map(c => c.serviceName).join(', ');
            setValidatingNextStep(false);
            AlertService.error(
              `Los siguientes servicios no están disponibles en el horario seleccionado: ${conflictList}. Por favor elige otro horario o servicios diferentes.`
            );
            return;
          }
          setValidatingNextStep(false);
        } catch (error) {
          console.error('Error al validar disponibilidad:', error);
          setValidatingNextStep(false);
          AlertService.error('Error al validar disponibilidad. Intenta nuevamente.');
          return;
        }
      }
      
      if (currentStep === 2 && step >= 3 && !validateStep2()) return;
      
      if (step === 4) {
        console.log(' Intentando ir al paso 4 desde paso', currentStep);
        
        if (!formData.date || !formData.time || selectedServices.length === 0) {
          console.warn('Faltan datos para validar');
          AlertService.error('Por favor completa fecha, hora y servicios antes de continuar');
          return;
        }
        
        try {
          const appointmentDateTime = new Date(`${formData.date}T${formData.time}:00`);
          const totalDurationMinutes = getTotalDuration();
          const endDateTime = new Date(appointmentDateTime.getTime() + totalDurationMinutes * 60000);
          const serviceIds = selectedServices.map(s => s.serviceId!);
          const excludeAppointmentId = isEditMode && editId ? parseInt(editId) : undefined;
          
          console.log('Verificando disponibilidad para ir a paso 4...');
          const result = await AppointmentService.checkTimeSlotAvailability(
            formatLocalDateTime(appointmentDateTime),
            formatLocalDateTime(endDateTime),
            serviceIds,
            excludeAppointmentId
          );
          
          console.log('Resultado:', result);
          
          if (!result.available && result.conflicts) {
            const conflictList = result.conflicts.map(c => c.serviceName).join(', ');
            console.warn('NO SE PUEDE IR A PASO 4 - CONFLICTOS:', conflictList);
            AlertService.error(
              `Los siguientes servicios no están disponibles en el horario seleccionado: ${conflictList}. Por favor elige otro horario o servicios diferentes.`
            );
            console.log(' Devolviendo al paso 1');
            setCurrentStep(1);
            return;
          }
          console.log('Sin conflictos, navegando a paso 4');
        } catch (error) {
          console.error('Error al validar:', error);
          AlertService.error('Error al validar disponibilidad. Intenta nuevamente.');
          return;
        }
      }
    }
    
    setCurrentStep(step);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (currentStep !== totalSteps) {
      return;
    }
    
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

    if (timeConflicts.length > 0) {
      const conflictList = timeConflicts.map(c => c.serviceName).join(', ');
      AlertService.error(
        `Los siguientes servicios no están disponibles en el horario seleccionado: ${conflictList}. Por favor regresa al paso 1 y elige otro horario o servicios diferentes.`
      );
      setCurrentStep(1);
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

      console.log('Validación final de disponibilidad antes de crear/actualizar...');
      const serviceIds = selectedServices.map(s => s.serviceId!);
      const excludeAppointmentId = isEditMode && editId ? parseInt(editId) : undefined;
      
      const finalCheck = await AppointmentService.checkTimeSlotAvailability(
        formatLocalDateTime(appointmentDateTime),
        formatLocalDateTime(endDateTime),
        serviceIds,
        excludeAppointmentId
      );

      if (!finalCheck.available && finalCheck.conflicts) {
        console.warn('CONFLICTO DETECTADO EN VALIDACIÓN FINAL - NO CREANDO CITA');
        const conflictList = finalCheck.conflicts.map(c => c.serviceName).join(', ');
        setLoading(false);
        AlertService.error(
          `El horario ya no está disponible. Los servicios "${conflictList}" han sido reservados por otro cliente. Por favor selecciona otro horario.`
        );
        setCurrentStep(1);
        return;
      }

      console.log('Horario confirmado disponible. Procediendo a crear/actualizar cita...');

      const productsForBackend: any[] = selectedProducts.map(item => ({
        ProductId: item.productId,
        Quantity: item.quantity
      }));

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
      <button
        type="button"
        className="btn"
        onClick={async () => {
          if (isEditMode) {
            const confirmed = await AlertService.confirm(
              '¿Volver atrás?',
              'Los cambios no guardados se perderán. ¿Estás seguro de que deseas volver?',
              'Sí, volver',
              'Cancelar'
            );
            if (confirmed) {
              router.push('/dashboard');
            }
          } else {
            router.push('/dashboard');
          }
        }}
        style={{
          position: 'fixed',
          top: '90px',
          right: '20px',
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
      {loadingData ? (
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
          <div className="spinner-border" style={{ color: '#6b4423' }} role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : (
      <div className="row g-0" style={{ alignItems: 'flex-start' }}>
      
        <div className="col-lg-3 p-4" style={{ paddingTop: '80px' }}>
          <div className="sticky-top text-start" style={{ maxWidth: '400px', top: '100px', zIndex: 10 }}>
            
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

        <div className="col-lg-9 p-4 mx-auto">
          <div 
            className="p-4 shadow-lg" 
            style={{ 
              backgroundColor: 'white', 
              borderRadius: '20px',
              width: '100%',
              maxWidth: '850px'
            }}
          >
            <div className="mb-4">
              <div className="d-flex align-items-center justify-content-between position-relative" style={{ marginBottom: '40px' }}>
                
                <div style={{
                  position: 'absolute',
                  top: '20px',
                  left: '10%',
                  right: '10%',
                  height: '3px',
                  backgroundColor: '#e0e0e0',
                  zIndex: 0
                }} />
                <div style={{
                  position: 'absolute',
                  top: '20px',
                  left: '10%',
                  width: `${((currentStep - 1) / (totalSteps - 1)) * 80}%`,
                  height: '3px',
                  backgroundColor: '#6b4423',
                  zIndex: 1,
                  transition: 'width 0.3s ease'
                }} />
                
                <div className="d-flex flex-column align-items-center" style={{ flex: 1, zIndex: 2, cursor: 'pointer' }} onClick={() => goToStep(1)}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: currentStep >= 1 ? '#6b4423' : '#e0e0e0',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '600',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease',
                    border: currentStep === 1 ? '3px solid #d4b5a0' : 'none'
                  }}>
                    {currentStep > 1 ? <i className="bi bi-check-lg"></i> : '1'}
                  </div>
                  <small style={{ 
                    marginTop: '8px', 
                    color: currentStep === 1 ? '#6b4423' : '#6c757d',
                    fontWeight: currentStep === 1 ? '600' : '400',
                    fontSize: '0.75rem',
                    textAlign: 'center'
                  }}>
                    Datos y Servicios
                  </small>
                </div>

                <div className="d-flex flex-column align-items-center" style={{ flex: 1, zIndex: 2, cursor: 'pointer' }} onClick={() => goToStep(2)}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: currentStep >= 2 ? '#6b4423' : '#e0e0e0',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '600',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease',
                    border: currentStep === 2 ? '3px solid #d4b5a0' : 'none'
                  }}>
                    {currentStep > 2 ? <i className="bi bi-check-lg"></i> : '2'}
                  </div>
                  <small style={{ 
                    marginTop: '8px', 
                    color: currentStep === 2 ? '#6b4423' : '#6c757d',
                    fontWeight: currentStep === 2 ? '600' : '400',
                    fontSize: '0.75rem',
                    textAlign: 'center'
                  }}>
                    Largo de Cabello
                  </small>
                </div>

                <div className="d-flex flex-column align-items-center" style={{ flex: 1, zIndex: 2, cursor: 'pointer' }} onClick={() => goToStep(3)}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: currentStep >= 3 ? '#6b4423' : '#e0e0e0',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '600',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease',
                    border: currentStep === 3 ? '3px solid #d4b5a0' : 'none'
                  }}>
                    {currentStep > 3 ? <i className="bi bi-check-lg"></i> : '3'}
                  </div>
                  <small style={{ 
                    marginTop: '8px', 
                    color: currentStep === 3 ? '#6b4423' : '#6c757d',
                    fontWeight: currentStep === 3 ? '600' : '400',
                    fontSize: '0.75rem',
                    textAlign: 'center'
                  }}>
                    Productos
                  </small>
                </div>

                <div className="d-flex flex-column align-items-center" style={{ flex: 1, zIndex: 2, cursor: 'pointer' }} onClick={() => goToStep(4)}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: currentStep >= 4 ? '#6b4423' : '#e0e0e0',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '600',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease',
                    border: currentStep === 4 ? '3px solid #d4b5a0' : 'none'
                  }}>
                    {currentStep > 4 ? <i className="bi bi-check-lg"></i> : '4'}
                  </div>
                  <small style={{ 
                    marginTop: '8px', 
                    color: currentStep === 4 ? '#6b4423' : '#6c757d',
                    fontWeight: currentStep === 4 ? '600' : '400',
                    fontSize: '0.75rem',
                    textAlign: 'center'
                  }}>
                    Resumen
                  </small>
                </div>
              </div>
            </div>

            <form 
              onSubmit={handleSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && currentStep !== totalSteps) {
                  e.preventDefault();
                }
              }}
            >
              {currentStep === 1 && (
                <div style={{ animation: 'fadeIn 0.3s ease-in' }}>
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

              {timeConflicts.length > 0 && (
                <div className="alert alert-danger d-flex align-items-start mb-4" role="alert" style={{ 
                  borderRadius: '12px',
                  border: '2px solid #dc3545',
                  backgroundColor: '#f8d7da'
                }}>
                  <i className="bi bi-exclamation-triangle-fill me-3" style={{ fontSize: '1.5rem', marginTop: '2px' }}></i>
                  <div>
                    <h6 className="alert-heading mb-2" style={{ fontWeight: '600' }}>
                      Horario no disponible
                    </h6>
                    <p className="mb-2">
                      Los siguientes servicios no están disponibles en el horario seleccionado porque ya están ocupados:
                    </p>
                    <ul className="mb-2 ps-3">
                      {timeConflicts.map(conflict => (
                        <li key={conflict.serviceId} style={{ fontWeight: '500' }}>
                          {conflict.serviceName}
                        </li>
                      ))}
                    </ul>
                    <p className="mb-0 small" style={{ fontWeight: '500' }}>
                      <strong>Soluciones:</strong><br />
                      • Selecciona otro horario más temprano o más tarde<br />
                      • Elige servicios diferentes que estén disponibles
                    </p>
                  </div>
                </div>
              )}

              {checkingAvailability && formData.date && formData.time && selectedServices.length > 0 && (
                <div className="alert alert-info d-flex align-items-center mb-4" role="alert" style={{ 
                  borderRadius: '12px',
                  backgroundColor: '#d1ecf1'
                }}>
                  <div className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></div>
                  <span>Verificando disponibilidad...</span>
                </div>
              )}

              <div className="mb-4">
                <label className="form-label" style={{ color: '#2c1810', fontWeight: '500' }}>
                  Servicios
                </label>
                <div className={`${touched.services && selectedServices.length === 0 ? 'is-invalid' : ''}`}>
                  <select
                    className="form-select"
                    value=""
                    onChange={(e) => {
                      const serviceId = e.target.value ? parseInt(e.target.value) : null;
                      if (serviceId) {
                        const service = services.find(s => s.serviceId === serviceId);
                        if (service && !selectedServices.find(s => s.serviceId === serviceId)) {
                          setSelectedServices([...selectedServices, service]);
                          setTouched(prev => ({ ...prev, services: true }));
                        } else if (selectedServices.find(s => s.serviceId === serviceId)) {
                          AlertService.error('Este servicio ya está seleccionado');
                        }
                      }
                    }}
                    style={{ 
                      padding: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e0e0e0',
                      backgroundColor: '#f8f9fa'
                    }}
                  >
                    <option value="">Selecciona un servicio para agregar</option>
                    {services.map(service => (
                      <option key={service.serviceId} value={service.serviceId}>
                        {service.serviceName} - ₡{service.price.toLocaleString()} ({service.durationMinutes} min)
                      </option>
                    ))}
                  </select>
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
                </div>
              )}

              {currentStep === 2 && (
                <div style={{ animation: 'fadeIn 0.3s ease-in' }}>
                  {hasHairService() ? (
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
                  ) : (
                    <div className="text-center p-5">
                      <i className="bi bi-check-circle-fill mb-3" style={{ fontSize: '3rem', color: '#6b4423' }}></i>
                      <h5 style={{ color: '#2c1810', fontWeight: '600' }}>No es necesario seleccionar largo de cabello</h5>
                      <p className="text-muted">Los servicios que seleccionaste no requieren especificar el largo del cabello.</p>
                    </div>
                  )}
                </div>
              )}

              {currentStep === 3 && (
                <div style={{ animation: 'fadeIn 0.3s ease-in' }}>
                  <div className="text-center mb-4">
                    <i className="bi bi-bag-heart" style={{ fontSize: '2.5rem', color: '#6b4423' }}></i>
                    <h4 className="mt-2" style={{ color: '#2c1810', fontWeight: '600' }}>Catálogo de Productos</h4>
                    <p className="text-muted">Selecciona los productos que deseas apartar para tu cita (opcional)</p>
                  </div>

                  <div style={{ 
                    maxHeight: '500px', 
                    overflowY: 'auto',
                    paddingRight: '10px'
                  }}>
                    <div className="row g-3">
                      {products
                        .filter(product => {
                          const isSelectedInAppointment = selectedProducts.some(sp => sp.productId === product.productId);
                          return product.isActive || isSelectedInAppointment;
                        })
                        .map(product => {
                        const productEntries = selectedProducts.filter(p => p.productId === product.productId);
                        const totalQuantity = productEntries.reduce((sum, p) => sum + p.quantity, 0);
                        const isSelected = productEntries.length > 0;
                        const selectedProduct = isSelected ? { productId: product.productId, quantity: totalQuantity } : null;
                        const isInactive = !product.isActive;
                        const inventory = inventories.find(inv => inv.productId === product.productId);
                        const availableStock = inventory?.quantity || 0;
                        const hasStock = availableStock > 0;
                        return (
                          <div className="col-md-6" key={product.productId}>
                            <div 
                              className="card shadow-sm h-100"
                              style={{
                                borderRadius: '12px',
                                border: isSelected ? '2px solid #6b4423' : '1px solid #d4b5a0',
                                backgroundColor: isSelected ? '#fff8f0' : 'white',
                                opacity: isInactive ? 0.7 : 1,
                                transition: 'all 0.3s ease'
                              }}
                            >
                              <div className="card-body p-3">
                                <div className="d-flex gap-3">
                                  <img 
                                    src={product.imageUrl} 
                                    alt={product.productName}
                                    style={{
                                      width: '90px',
                                      height: '90px',
                                      objectFit: 'cover',
                                      borderRadius: '8px',
                                      filter: isInactive ? 'grayscale(50%)' : 'none'
                                    }}
                                  />
                                  <div className="flex-grow-1 d-flex flex-column justify-content-between">
                                    <div>
                                      <h6 className="mb-1" style={{ 
                                        fontSize: '0.95rem', 
                                        fontWeight: '600',
                                        color: '#2c1810',
                                        lineHeight: '1.2'
                                      }}>
                                        {product.productName}
                                      </h6>
                                      <p className="mb-2" style={{ 
                                        fontSize: '0.8rem', 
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
                                        fontSize: '1rem', 
                                        fontWeight: '700',
                                        color: '#6b4423'
                                      }}>
                                        ₡{product.price.toLocaleString()}
                                      </p>
                                    </div>
                                    
                                    {isSelected ? (
                                      <div className="d-flex align-items-center gap-2 mt-2">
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
                                                if (val >= 1) {
                                                  const productInventory = inventories.find(inv => inv.productId === product.productId);
                                                  if (productInventory && val > productInventory.quantity) {
                                                    AlertService.error(
                                                      'Stock insuficiente', 
                                                      `No hay suficiente stock del producto en tienda. Stock disponible: ${productInventory.quantity}. Selecciona una cantidad menor.`
                                                    );
                                                    return;
                                                  }
                                                  updateProductQuantity(product.productId!, val);
                                                }
                                              }
                                            }}
                                            disabled={isInactive}
                                            style={{
                                              width: '50px',
                                              textAlign: 'center',
                                              border: 'none',
                                              fontSize: '0.95rem',
                                              fontWeight: '600',
                                              backgroundColor: isInactive ? '#f0f0f0' : 'white',
                                              cursor: isInactive ? 'not-allowed' : 'text'
                                            }}
                                            min="1"
                                          />
                                          <button
                                            type="button"
                                            onClick={() => updateProductQuantity(product.productId!, selectedProduct!.quantity + 1)}
                                            disabled={isInactive || (hasStock && selectedProduct!.quantity >= availableStock)}
                                            className="btn btn-sm px-2 py-0"
                                            style={{ 
                                              color: (isInactive || (hasStock && selectedProduct!.quantity >= availableStock)) ? '#ccc' : '#6b4423',
                                              border: 'none',
                                              fontSize: '1.2rem',
                                              cursor: (isInactive || (hasStock && selectedProduct!.quantity >= availableStock)) ? 'not-allowed' : 'pointer'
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
                                            fontSize: '0.8rem',
                                            padding: '6px 0',
                                            borderRadius: '6px',
                                            border: 'none'
                                          }}
                                        >
                                          Quitar
                                        </button>
                                      </div>
                                    ) : (
                                      <div>
                                        <button
                                          type="button"
                                          onClick={() => toggleProductSelection(product.productId!)}
                                          disabled={isInactive || !hasStock}
                                          className="btn btn-sm w-100 mt-2"
                                          style={{
                                            backgroundColor: (isInactive || !hasStock) ? '#ccc' : '#6b4423',
                                            color: 'white',
                                            fontSize: '0.85rem',
                                            padding: '8px',
                                            borderRadius: '6px',
                                            border: 'none',
                                            fontWeight: '500',
                                            cursor: (isInactive || !hasStock) ? 'not-allowed' : 'pointer'
                                          }}
                                        >
                                          <i className={`bi ${hasStock ? 'bi-check-circle' : 'bi-x-circle'} me-1`}></i>
                                          {isInactive ? 'No disponible' : (hasStock ? 'Seleccionar' : 'Sin stock')}
                                        </button>
                                        {!isInactive && !hasStock && (
                                          <small className="text-danger d-block text-center mt-1" style={{ fontSize: '0.75rem' }}>
                                            Sin stock disponible
                                          </small>
                                        )}
                                        {!isInactive && hasStock && (
                                          <small className="text-muted d-block text-center mt-1" style={{ fontSize: '0.75rem' }}>
                                            Stock: {availableStock}
                                          </small>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {selectedProducts.length > 0 && (
                    <div className="mt-4 p-3 text-center" style={{ 
                      backgroundColor: '#6b4423', 
                      borderRadius: '12px',
                      color: 'white'
                    }}>
                      <div style={{ fontWeight: '600', fontSize: '1rem' }}>
                        <i className="bi bi-cart-check me-2"></i>
                        {(() => {
                          const groupedProducts = selectedProducts.reduce((acc, item) => {
                            const existing = acc.find(p => p.productId === item.productId);
                            if (existing) {
                              existing.quantity += item.quantity;
                            } else {
                              acc.push({ productId: item.productId, quantity: item.quantity });
                            }
                            return acc;
                          }, [] as { productId: number; quantity: number }[]);
                          return groupedProducts.length;
                        })()} producto{selectedProducts.length > 1 ? 's' : ''} seleccionado{selectedProducts.length > 1 ? 's' : ''}
                      </div>
                      <div className="mt-2" style={{ fontSize: '0.9rem' }}>
                        Total productos: ₡{getProductsCost().toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentStep === 4 && (
                <div style={{ animation: 'fadeIn 0.3s ease-in' }}>
                  <div className="text-center mb-4">
                    <i className="bi bi-clipboard-check" style={{ fontSize: '2.5rem', color: '#6b4423' }}></i>
                    <h4 className="mt-2" style={{ color: '#2c1810', fontWeight: '600' }}>Resumen de tu Cita</h4>
                    <p className="text-muted">Revisa los detalles antes de confirmar</p>
                  </div>

                  <div className="card mb-3" style={{ border: '2px solid #e8d5c4', borderRadius: '12px' }}>
                    <div className="card-body">
                      <h6 style={{ color: '#6b4423', fontWeight: '600', marginBottom: '15px' }}>
                        <i className="bi bi-person-circle me-2"></i>Información Personal
                      </h6>
                      <div className="row">
                        <div className="col-md-6 mb-2">
                          <small className="text-muted">Nombre:</small>
                          <div style={{ fontWeight: '500', color: '#2c1810' }}>{formData.fullName}</div>
                        </div>
                        <div className="col-md-6 mb-2">
                          <small className="text-muted">Email:</small>
                          <div style={{ fontWeight: '500', color: '#2c1810' }}>{formData.email}</div>
                        </div>
                        <div className="col-md-6 mb-2">
                          <small className="text-muted">Teléfono:</small>
                          <div style={{ fontWeight: '500', color: '#2c1810' }}>{formData.phone}</div>
                        </div>
                        <div className="col-md-6 mb-2">
                          <small className="text-muted">Fecha y Hora:</small>
                          <div style={{ fontWeight: '500', color: '#2c1810' }}>
                            {formData.date && new Date(formData.date + 'T00:00:00').toLocaleDateString('es-ES', { 
                              weekday: 'long', 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                            {formData.time && ` - ${(() => {
                              const [hour, minute] = formData.time.split(':');
                              const hourNum = parseInt(hour);
                              const ampm = hourNum >= 12 ? 'PM' : 'AM';
                              const displayHour = hourNum > 12 ? hourNum - 12 : (hourNum === 0 ? 12 : hourNum);
                              return `${displayHour}:${minute} ${ampm}`;
                            })()}`}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="card mb-3" style={{ border: '2px solid #e8d5c4', borderRadius: '12px' }}>
                    <div className="card-body">
                      <h6 style={{ color: '#6b4423', fontWeight: '600', marginBottom: '15px' }}>
                        <i className="bi bi-scissors me-2"></i>Servicios Seleccionados
                      </h6>
                      {selectedServices.map((service, index) => (
                        <div key={`summary-${service.serviceId}-${index}`} className="d-flex justify-content-between align-items-center mb-2 pb-2" style={{ borderBottom: '1px solid #f0f0f0' }}>
                          <div>
                            <div style={{ fontWeight: '500', color: '#2c1810' }}>{index + 1}. {service.serviceName}</div>
                            <small className="text-muted">{service.durationMinutes} minutos</small>
                          </div>
                          <div style={{ fontWeight: '600', color: '#6b4423' }}>₡{service.price.toLocaleString()}</div>
                        </div>
                      ))}
                      {hairLength && getHairServiceCount() > 0 && (
                        <div className="mt-2 pt-2" style={{ borderTop: '2px solid #e8d5c4' }}>
                          <div className="d-flex justify-content-between align-items-center">
                            <small style={{ color: '#2c1810' }}>Largo de cabello (Opción {hairLength})</small>
                            <small style={{ fontWeight: '600', color: '#6b4423' }}>+₡{getHairLengthCost().toLocaleString()}</small>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {selectedProducts.length > 0 && (
                    <div className="card mb-3" style={{ border: '2px solid #e8d5c4', borderRadius: '12px' }}>
                      <div className="card-body">
                        <h6 style={{ color: '#6b4423', fontWeight: '600', marginBottom: '15px' }}>
                          <i className="bi bi-bag-heart me-2"></i>Productos Apartados
                        </h6>
                        {(() => {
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
                              <div key={`summary-product-${item.productId}`} className="d-flex justify-content-between align-items-center mb-2 pb-2" style={{ borderBottom: '1px solid #f0f0f0' }}>
                                <div>
                                  <div style={{ fontWeight: '500', color: '#2c1810' }}>{product.productName}</div>
                                  <small className="text-muted">Cantidad: {item.quantity}</small>
                                </div>
                                <div style={{ fontWeight: '600', color: '#6b4423' }}>₡{(product.price * item.quantity).toLocaleString()}</div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  )}

                  <div className="card" style={{ border: '3px solid #6b4423', borderRadius: '12px', backgroundColor: '#f8f5f0' }}>
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <h5 className="mb-1" style={{ color: '#2c1810', fontWeight: '700' }}>TOTAL A PAGAR:</h5>
                          <small className="text-muted">Duración total: {getTotalDuration()} minutos</small>
                        </div>
                        <div className="text-end">
                          <div style={{ color: '#6b4423', fontWeight: '700', fontSize: '1.8rem' }}>
                            ₡{getTotalCost().toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="d-flex gap-2 mt-4">
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={prevStep}
                    className="btn"
                    style={{
                      flex: 1,
                      backgroundColor: '#6c757d',
                      color: 'white',
                      padding: '12px',
                      borderRadius: '8px',
                      border: 'none',
                      fontWeight: '500'
                    }}
                  >
                    <i className="bi bi-arrow-left me-2"></i>
                    Anterior
                  </button>
                )}
                
                {currentStep < totalSteps ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    disabled={validatingNextStep}
                    className="btn"
                    style={{
                      flex: 1,
                      backgroundColor: validatingNextStep ? '#999' : '#6b4423',
                      color: 'white',
                      padding: '12px',
                      borderRadius: '8px',
                      border: 'none',
                      fontWeight: '500',
                      cursor: validatingNextStep ? 'wait' : 'pointer'
                    }}
                  >
                    {validatingNextStep ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Validando...
                      </>
                    ) : (
                      <>
                        Siguiente
                        <i className="bi bi-arrow-right ms-2"></i>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="btn"
                    disabled={loading}
                    style={{
                      flex: 1,
                      backgroundColor: '#d4b5a0',
                      color: 'white',
                      padding: '15px',
                      borderRadius: '10px',
                      fontSize: '1.1rem',
                      fontWeight: '500',
                      border: 'none',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        {isEditMode ? 'Actualizando...' : 'Procesando...'}
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check-circle me-2"></i>
                        {isEditMode ? 'Actualizar Cita' : 'Agendar Cita'}
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
