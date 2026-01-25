'use client';

import { useState, useEffect, FormEvent, ChangeEvent, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ServiceService } from '@/services/service.service';
import { Service, UpdateServiceRequest } from '@/models/Service';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import Link from 'next/link';
import 'bootstrap/dist/css/bootstrap.min.css';

function UpdateServiceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serviceId = searchParams.get('id');

  const [formData, setFormData] = useState<UpdateServiceRequest>({
    serviceName: '',
    serviceDescription: '',
    price: 0,
    durationMinutes: 0,
    image: undefined,
    serviceType: '',
    isActive: true,
  });

  const [currentImageUrl, setCurrentImageUrl] = useState<string>('');
  const [imagePreview, setImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
    if (serviceId) {
      loadServiceData(parseInt(serviceId));
    }
  }, [serviceId]);

  const loadServiceData = async (id: number) => {
    try {
      setLoadingData(true);
      const service = await ServiceService.getServiceById(id);
      
      setFormData({
        serviceName: service.serviceName,
        serviceDescription: service.serviceDescription || '',
        price: service.price,
        durationMinutes: service.durationMinutes,
        image: undefined,
        serviceType: service.serviceType || '',
        isActive: service.isActive || true,
      });

      if (service.imageUrl) {
        setCurrentImageUrl(service.imageUrl);
        setImagePreview(service.imageUrl);
      }
    } catch (error) {
      await AlertService.error('Error', 'No se pudo cargar la información del servicio');
      router.push('/services');
    } finally {
      setLoadingData(false);
    }
  };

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

    if (!serviceId) {
      await AlertService.error('Error', 'ID de servicio no válido');
      return;
    }

    setLoading(true);
    try {
      await ServiceService.updateService(parseInt(serviceId), formData);
      await AlertService.success('¡Actualizado!', 'El servicio se actualizó correctamente', 2000);
      router.push('/services');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al actualizar servicio';
      await AlertService.error('Error al actualizar', message);
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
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
      
      <main className="py-5">
        <div className="container">
          <Link href="/services" className="btn btn-secondary mb-4">
            <i className="bi bi-arrow-left me-2"></i>
            Volver
          </Link>

          <div className="row justify-content-center">
            <div className="col-lg-8">
              <div className="card shadow-lg">
                <div className="card-header bg-warning text-dark">
                  <h3 className="card-title mb-0">
                    <i className="bi bi-pencil me-2"></i>
                    Editar Servicio
                  </h3>
                </div>
                <div className="card-body">
                  <form onSubmit={handleSubmit} noValidate>
                    <div className="row">
                      <div className="col-md-6 mb-3">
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

                      <div className="col-md-6 mb-3">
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
                      <label htmlFor="image" className="form-label">
                        Imagen del Servicio
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        id="image"
                        name="image"
                        accept="image/*"
                        onChange={handleImageChange}
                      />
                      <small className="text-muted">
                        Dejar vacío para mantener la imagen actual
                      </small>
                      
                      {imagePreview && (
                        <div className="mt-3">
                          <small className="text-muted d-block mb-2">
                            {formData.image ? 'Nueva imagen:' : 'Imagen actual:'}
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
                      <Link href="/services" className="btn btn-secondary">
                        <i className="bi bi-x-circle me-2"></i>
                        Cancelar
                      </Link>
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
                            Actualizando...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-save me-2"></i>
                            Guardar Cambios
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
      </main>
      
      <Footer />
    </>
  );
}

export default function UpdateServicePage() {
  return (
    <Suspense fallback={
      <>
        <Navbar />
        <div className="container mt-5 text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
        <Footer />
      </>
    }>
      <UpdateServiceContent />
    </Suspense>
  );
}
