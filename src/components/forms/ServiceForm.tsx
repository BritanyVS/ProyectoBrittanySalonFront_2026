'use client';

import { useState, FormEvent, ChangeEvent } from 'react';
import { CreateServiceRequest } from '@/models/Service';
import { ServiceService } from '@/services/service.service';
import 'bootstrap/dist/css/bootstrap.min.css';

interface ServiceFormProps {
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
}

export default function ServiceForm({ onSuccess, onError }: ServiceFormProps) {
  const [formData, setFormData] = useState<CreateServiceRequest>({
    serviceName: '',
    serviceDescription: '',
    price: 0,
    durationMinutes: 0,
    image: undefined,
    serviceType: '',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'price' || name === 'durationMinutes' ? parseFloat(value) || 0 : value,
    }));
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

    setLoading(true);
    try {
      await ServiceService.createService(formData);
      onSuccess?.('Servicio creado exitosamente');
      
      // Limpiar formulario
      handleReset();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al crear servicio';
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
    
    // Limpiar el input de archivo
    const fileInput = document.getElementById('imageUrl') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <div className="card shadow-lg">
            <div className="card-header card-header-pink">
              <h3 className="card-title mb-0">Crear Nuevo Servicio</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="serviceName" className="form-label">
                    Nombre del Servicio <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="serviceName"
                    name="serviceName"
                    value={formData.serviceName}
                    onChange={handleChange}
                    placeholder="Ej: Corte de cabello"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="serviceDescription" className="form-label">
                    Descripción
                  </label>
                  <textarea
                    className="form-control"
                    id="serviceDescription"
                    name="serviceDescription"
                    value={formData.serviceDescription}
                    onChange={handleChange}
                    placeholder="Descripción del servicio"
                    rows={3}
                  />
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label htmlFor="price" className="form-label">
                      Precio <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">$</span>
                      <input
                        type="number"
                        className="form-control"
                        id="price"
                        name="price"
                        value={formData.price}
                        onChange={handleChange}
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        required
                      />
                    </div>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="durationMinutes" className="form-label">
                      Duración (minutos) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      id="durationMinutes"
                      name="durationMinutes"
                      value={formData.durationMinutes}
                      onChange={handleChange}
                      placeholder="Ej: 30"
                      min="0"
                      required
                    />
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
                    value={formData.serviceType}
                    onChange={handleChange}
                  >
                    <option value="">Seleccionar tipo</option>
                    <option value="Cabello">Cabello</option>
                    <option value="Pestañas">Pestañas</option>
                    <option value="Barbería">Barbería</option>
                  </select>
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
                  
                  {imagePreview && (
                    <div className="mt-3">
                      <small className="text-muted d-block mb-2">Vista previa:</small>
                      <img
                        src={imagePreview}
                        alt="Vista previa"
                        className="img-thumbnail"
                        style={{ maxWidth: '200px', maxHeight: '200px' }}
                      />
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="submit"
                    className="btn btn-success flex-grow-1"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Creando...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check-circle me-2"></i>
                        Crear Servicio
                      </>
                    )}
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-secondary"
                    onClick={handleReset}
                  >
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Limpiar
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
