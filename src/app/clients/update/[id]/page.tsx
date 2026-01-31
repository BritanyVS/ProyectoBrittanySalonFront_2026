'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import ClientForm from '@/components/forms/ClientForm';
import { ClientService } from '@/services/client.service';
import { Client } from '@/models/Client';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { AlertService } from '@/components/common/AlertService';

export default function EditEmployeePage() {
  const router = useRouter();
  const params = useParams();
  const clientId = params.id as string;

  const [employee, setEmployee] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEmployee = async () => {
      try {
        const data = await ClientService.getClientById(Number(clientId));
        setEmployee(data);
      } catch (error) {
        console.error('Error cargando cliente:', error);
      } finally {
        setLoading(false);
      }
    };

    loadEmployee();
  }, [clientId]);

  const handleSuccess = () => {
    setTimeout(() => {
      router.push('/clients');
    }, 2000);
  };

  const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    const hasChanges = (window as any).__formHasChanges?.();

    if (hasChanges) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si vuelves, los datos ingresados se perderán',
        'Sí, volver',
        'No, continuar editando'
      );

      if (result) {
        router.push('/clients');
      }
    } else {
      router.push('/clients');
    }
  };

  if (loading) return <div className="container py-5">Cargando...</div>;
  if (!employee) return <div className="container py-5">Cliente no encontrado</div>;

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

        <ClientForm
          mode="edit"
          initialData={employee}
          onSuccess={handleSuccess}
        />
      </main>

      <Footer />
    </>
  );
}
