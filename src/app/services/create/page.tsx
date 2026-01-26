'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ServiceForm from '@/components/forms/ServiceForm';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function CreateServicePage() {
  const router = useRouter();

  useEffect(() => {
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const handleSuccess = async (message: string) => {
    await AlertService.success('¡Éxito!', message, 2000);
    router.push('/services');
  };

  const handleError = async (error: string) => {
    await AlertService.error('Error al crear servicio', error);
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
        'Si vuelves, los datos ingresados se perderán',
        'Sí, volver',
        'No, continuar creando'
      );
      
      if (result) {
        router.push('/services');
      }
    } else {
      router.push('/services');
    }
  };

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
          onSuccess={handleSuccess} 
          onError={handleError}
          onCancel={handleCancel}
        />
      </main>
      
      <Footer />
    </>
  );
}
