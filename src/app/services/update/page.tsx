'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ServiceService } from '@/services/service.service';
import { Service } from '@/models/Service';
import { AlertService } from '@/components/common/AlertService';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ServiceForm from '@/components/forms/ServiceForm';
import Link from 'next/link';
import 'bootstrap/dist/css/bootstrap.min.css';

function UpdateServiceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serviceId = searchParams.get('id');

  const [serviceData, setServiceData] = useState<Service | null>(null);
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
      setServiceData(service);
    } catch (error) {
      await AlertService.error('Error', 'No se pudo cargar la información del servicio');
      router.push('/services');
    } finally {
      setLoadingData(false);
    }
  };

  const handleSuccess = async (message: string) => {
    await AlertService.success('¡Actualizado!', message, 2000);
    router.push('/services');
  };

  const handleError = async (error: string) => {
    await AlertService.error('Error al actualizar', error);
  };

  const handleCancel = () => {
    router.push('/services');
  };

  const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    
    // Verificar si hay cambios sin guardar
    const hasChanges = (window as any).__formHasChanges?.();
    
    if (hasChanges) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si vuelves, los cambios no guardados se perderán',
        'Sí, volver',
        'No, continuar editando'
      );
      
      if (result) {
        router.push('/services');
      }
    } else {
      router.push('/services');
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

  if (!serviceData || !serviceId) {
    return (
      <>
        <Navbar />
        <div className="container mt-5">
          <div className="alert alert-danger">
            No se encontró el servicio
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
          <a href="#" onClick={handleBackClick} className="btn btn-secondary mb-4">
            <i className="bi bi-arrow-left me-2"></i>
            Volver
          </a>
        </div>

        <ServiceForm
          mode="edit"
          serviceId={parseInt(serviceId)}
          initialData={serviceData}
          onSuccess={handleSuccess}
          onError={handleError}
          onCancel={handleCancel}
        />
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
