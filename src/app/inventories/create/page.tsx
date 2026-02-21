'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import InventoryForm from '@/components/forms/InventoryForm';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function CreateInventoryPage() {
  const router = useRouter();

  useEffect(() => {
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  // ✅ El Form ya muestra alerta de éxito. Aquí solo redirigimos.
  const handleSuccess = async (_message: string) => {
    router.push('/inventories');
  };

  // ✅ No mostrar alert aquí, para evitar doble modal (Form ya la muestra)
  const handleError = async (_error: string) => {
    // opcional: console.log(_error);
  };

  const handleCancel = () => {
    router.push('/inventories');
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

      if (result) router.push('/inventories');
    } else {
      router.push('/inventories');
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
          mode="create"          // ✅ IMPORTANTE
          onSuccess={handleSuccess}
          onError={handleError}
          onCancel={handleCancel}
        />
      </main>

      <Footer />
    </>
  );
}