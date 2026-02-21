'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import InventoryForm from '@/components/forms/InventoryForm'; // <-- ajusta la ruta si tu componente está en otro lado
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function CreateInventoryPage() {
  const router = useRouter();

  useEffect(() => {
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const handleSuccess = async (message: string) => {
    await AlertService.success('¡Éxito!', message, 2000);
    router.push('/inventories'); // <-- cambia a /inventories si tu listado usa plural
  };

  const handleError = async (error: string) => {
    await AlertService.error('Error al registrar inventario', error);
  };

  const handleCancel = () => {
    router.push('/inventories'); // <-- cambia a /inventories si aplica
  };

  const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    const hasChanges = (window as any).__formHasChanges?.();

    if (hasChanges) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si vuelves, los datos ingresados se perderán',
        'Sí, volver',
        'No, continuar'
      );

      if (result) {
        router.push('/inventories'); // <-- cambia a /inventories si aplica
      }
    } else {
      router.push('/inventories'); // <-- cambia a /inventories si aplica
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

        <InventoryForm
          onSuccess={handleSuccess}
          onError={handleError}
          onCancel={handleCancel}
        />
      </main>

      <Footer />
    </>
  );
}
