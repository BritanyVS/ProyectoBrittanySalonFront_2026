'use client';

import { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { CreateServiceRequest, UpdateServiceRequest, Service } from '@/models/Service';
import { ServiceService } from '@/services/service.service';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface ServiceFormProps {
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
  onCancel?: () => void;
  serviceId?: number;
  initialData?: Service;
  mode?: 'create' | 'edit';
}

export default function ServiceForm({ 
  onSuccess, 
  onError, 
  onCancel,
  serviceId, 
  initialData,
  mode = 'create' 
}: ServiceFormProps) {
  const [formData, setFormData] = useState<CreateServiceRequest | UpdateServiceRequest>({
    serviceName: '',
    serviceDescription: '',
    price: 0,
    durationMinutes: 0,
    image: undefined,
    serviceType: '',
    ...(mode === 'edit' && { isActive: true }),
  });

  const [initialFormData, setInitialFormData] = useState<CreateServiceRequest | UpdateServiceRequest>({
    serviceName: '',
    serviceDescription: '',
    price: 0,
    durationMinutes: 0,
    image: undefined,
    serviceType: '',
    ...(mode === 'edit' && { isActive: true }),
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [initialImagePreview, setInitialImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [touched, setTouched] = useState<{[key: string]: boolean}>({});
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({});

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      console.log('Cargando datos del servicio:', initialData);
      console.log('Tipo de servicio:', initialData.serviceType);
      
      const initData = {
        serviceName: initialData.serviceName,
        serviceDescription: initialData.serviceDescription || '',
        price: initialData.price,
        durationMinutes: initialData.durationMinutes,
        image: undefined,
        serviceType: initialData.serviceType || '',
        isActive: initialData.isActive || true,
      };
      setFormData(initData);
      setInitialFormData(initData);

      if (initialData.imageUrl) {
        setImagePreview(initialData.imageUrl);
        setInitialImagePreview(initialData.imageUrl);
      }
    }
  }, [mode, initialData?.serviceId, initialData?.serviceName, initialData?.serviceType]);

  useEffect(() => {
    const hasChanges = 
      formData.serviceName !== initialFormData.serviceName ||
      formData.serviceDescription !== initialFormData.serviceDescription ||
      formData.price !== initialFormData.price ||
      formData.durationMinutes !== initialFormData.durationMinutes ||
      formData.serviceType !== initialFormData.serviceType ||
      imagePreview !== initialImagePreview;
    
    setIsDirty(hasChanges);
  }, [formData, imagePreview, initialFormData, initialImagePreview]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name === 'price') {
      const numValue = value.replace(/[^0-9]/g, ''); 
      const priceValue = numValue === '' ? 0 : parseInt(numValue);
      setFormData((prev) => ({ ...prev, [name]: priceValue }));
    } else if (name === 'durationMinutes') {
      const numValue = value.replace(/[^0-9]/g, '');
      const duration = numValue === '' ? 0 : parseInt(numValue);
      setFormData((prev) => ({ ...prev, [name]: duration }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    
    setTouched((prev) => ({ ...prev, [name]: true }));
    
    validateField(name, value);
  };

  const hasSpecialCharacters = (text: string): boolean => {
    const specialCharsRegex = /[<>{}[\]|\\^~`?!@#$%&*()+=]/;
    return specialCharsRegex.test(text);
  };

  const validateField = (name: string, value: any) => {
    const errors: {[key: string]: string} = { ...validationErrors };
    
    if (name === 'serviceName') {
      if (!value.trim()) {
        errors.serviceName = 'El nombre es obligatorio';
      } else if (hasSpecialCharacters(value)) {
        errors.serviceName = 'El nombre no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
      } else {
        delete errors.serviceName;
      }
    }
    
    if (name === 'serviceDescription' && value) {
      if (hasSpecialCharacters(value)) {
        errors.serviceDescription = 'La descripción no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
      } else {
        delete errors.serviceDescription;
      }
    } else if (name === 'serviceDescription' && !value) {
      delete errors.serviceDescription;
    }
    
    if (name === 'serviceType' && value) {
      if (hasSpecialCharacters(value)) {
        errors.serviceType = 'El tipo de servicio no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
      } else {
        delete errors.serviceType;
      }
    } else if (name === 'serviceType' && !value) {
      delete errors.serviceType;
    }
    
    if (name === 'price' && (!value || value === 0)) {
      errors.price = 'El precio es obligatorio y debe ser mayor a 0';
    } else if (name === 'price') {
      delete errors.price;
    }
    
    if (name === 'durationMinutes' && (!value || value === 0)) {
      errors.durationMinutes = 'La duración es obligatoria y debe ser mayor a 0';
    } else if (name === 'durationMinutes') {
      delete errors.durationMinutes;
    }
    
    setValidationErrors(errors);
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setFormData((prev) => ({ ...prev, image: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setTouched({
      serviceName: true,
      price: true,
      durationMinutes: true,
      serviceDescription: true,
      serviceType: true,
    });

    const errors: {[key: string]: string} = {};
    
    if (!formData.serviceName.trim()) {
      errors.serviceName = 'El nombre es obligatorio';
    } else if (hasSpecialCharacters(formData.serviceName)) {
      errors.serviceName = 'El nombre no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
    }
    
    if (formData.serviceDescription && hasSpecialCharacters(formData.serviceDescription)) {
      errors.serviceDescription = 'La descripción no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
    }
    
    if (formData.serviceType && hasSpecialCharacters(formData.serviceType)) {
      errors.serviceType = 'El tipo de servicio no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
    }
    
    if (!formData.price || formData.price === 0) {
      errors.price = 'El precio es obligatorio y debe ser mayor a 0';
    }
    
    if (!formData.durationMinutes || formData.durationMinutes === 0) {
      errors.durationMinutes = 'La duración es obligatoria y debe ser mayor a 0';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      await AlertService.error('Error de validación', 'Por favor completa todos los campos obligatorios correctamente');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'edit' && serviceId) {
        await ServiceService.updateService(serviceId, formData as UpdateServiceRequest);
        onSuccess?.('Servicio actualizado exitosamente');
      } else {
        await ServiceService.createService(formData as CreateServiceRequest);
        onSuccess?.('Servicio creado exitosamente');
        handleReset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : `Error al ${mode === 'edit' ? 'actualizar' : 'crear'} servicio`;
      onError?.(message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      serviceName: '',
      serviceDescription: '',
      price: 0,
      durationMinutes: 0,
      image: undefined,
      serviceType: '',
    });
    setImageFile(null);
    setImagePreview('');
    
    const fileInput = document.getElementById('imageUrl') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
    setIsDirty(false);
  };

  const handleCancel = async () => {
    if (isDirty) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si cancelas, los cambios no guardados se perderán',
        'Sí, cancelar',
        'No, continuar editando'
      );
      
      if (result) {
        onCancel?.();
      }
    } else {
      onCancel?.();
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__formHasChanges = () => isDirty;
      (window as any).__confirmCancel = handleCancel;
    }
  }, [isDirty]);

  useEffect(() => {
    console.log('FormData actualizado - serviceType:', formData.serviceType);
  }, [formData.serviceType]);

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-lg">
            <div className={`card-header ${mode === 'edit' ? 'bg-warning text-dark' : 'card-header-pink'}`}>
              <h3 className="card-title mb-0">
                {mode === 'edit' ? (
                  <>
                    <i className="bi bi-pencil me-2"></i>
                    Editar Servicio
                  </>
                ) : (
                  'Crear Nuevo Servicio'
                )}
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="serviceName" className="form-label">
                    Nombre del Servicio <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control ${touched.serviceName && validationErrors.serviceName ? 'is-invalid' : ''} ${touched.serviceName && !validationErrors.serviceName && formData.serviceName ? 'is-valid' : ''}`}
                    id="serviceName"
                    name="serviceName"
                    value={formData.serviceName}
                    onChange={handleChange}
                    onBlur={() => setTouched(prev => ({ ...prev, serviceName: true }))}
                    placeholder="Ej: Corte de cabello"
                    required
                  />
                  {touched.serviceName && validationErrors.serviceName && (
                    <div className="invalid-feedback">{validationErrors.serviceName}</div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="serviceDescription" className="form-label">
                    Descripción
                  </label>
                  <textarea
                    className={`form-control ${touched.serviceDescription && validationErrors.serviceDescription ? 'is-invalid' : ''} ${touched.serviceDescription && !validationErrors.serviceDescription && formData.serviceDescription ? 'is-valid' : ''}`}
                    id="serviceDescription"
                    name="serviceDescription"
                    value={formData.serviceDescription}
                    onChange={handleChange}
                    onBlur={() => setTouched(prev => ({ ...prev, serviceDescription: true }))}
                    placeholder="Descripción del servicio"
                    rows={3}
                  />
                  {touched.serviceDescription && validationErrors.serviceDescription && (
                    <div className="invalid-feedback">{validationErrors.serviceDescription}</div>
                  )}
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label htmlFor="price" className="form-label">
                      Precio <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">₡</span>
                      <input
                        type="text"
                        className={`form-control ${touched.price && validationErrors.price ? 'is-invalid' : ''} ${touched.price && !validationErrors.price && formData.price > 0 ? 'is-valid' : ''}`}
                        id="price"
                        name="price"
                        value={formData.price === 0 ? '' : formData.price}
                        onChange={handleChange}
                        onBlur={() => setTouched(prev => ({ ...prev, price: true }))}
                        placeholder="0"
                        required
                      />
                      {touched.price && validationErrors.price && (
                        <div className="invalid-feedback">{validationErrors.price}</div>
                      )}
                    </div>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="durationMinutes" className="form-label">
                      Duración (minutos) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className={`form-control ${touched.durationMinutes && validationErrors.durationMinutes ? 'is-invalid' : ''} ${touched.durationMinutes && !validationErrors.durationMinutes && formData.durationMinutes > 0 ? 'is-valid' : ''}`}
                      id="durationMinutes"
                      name="durationMinutes"
                      value={formData.durationMinutes === 0 ? '' : formData.durationMinutes}
                      onChange={handleChange}
                      onBlur={() => setTouched(prev => ({ ...prev, durationMinutes: true }))}
                      placeholder="Ej: 30"
                      required
                    />
                    {touched.durationMinutes && validationErrors.durationMinutes && (
                      <div className="invalid-feedback">{validationErrors.durationMinutes}</div>
                    )}
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="serviceType" className="form-label">
                    Tipo de Servicio
                  </label>
                  <select
                    className="form-select"
                    id="serviceType"
                    name="serviceType"
                    value={formData.serviceType || ''}
                    onChange={handleChange}
                  >
                    <option value="">Seleccionar tipo</option>
                    <option value="Cabello">Cabello</option>
                    <option value="Pestañas">Pestañas</option>
                    <option value="Barbería">Barbería</option>
                  </select>
                  {mode === 'edit' && (
                    <small className="text-muted d-block mt-1">
                      Tipo actual: {formData.serviceType || 'No especificado'}
                    </small>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="imageUrl" className="form-label">
                    Imagen del Servicio
                  </label>
                  <input
                    type="file"
                    className="form-control"
                    id="imageUrl"
                    name="imageUrl"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  {mode === 'edit' && (
                    <small className="text-muted d-block mt-1">
                      Dejar vacío para mantener la imagen actual
                    </small>
                  )}
                  
                  {imagePreview && (
                    <div className="mt-3">
                      <small className="text-muted d-block mb-2">
                        {formData.image ? 'Nueva imagen:' : mode === 'edit' ? 'Imagen actual:' : 'Vista previa:'}
                      </small>
                      <img
                        src={imagePreview}
                        alt="Vista previa"
                        className="img-thumbnail"
                        style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'cover' }}
                      />
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2 justify-content-end">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCancel}
                  >
                    <i className="bi bi-x-circle me-2"></i>
                    Cancelar
                  </button>
                  {mode === 'create' && (
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary"
                      onClick={handleReset}
                      disabled={loading}
                    >
                      <i className="bi bi-arrow-clockwise me-2"></i>
                      Limpiar
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-success"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        {mode === 'edit' ? 'Actualizando...' : 'Creando...'}
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check-circle me-2"></i>
                        {mode === 'edit' ? 'Guardar Cambios' : 'Crear Servicio'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
