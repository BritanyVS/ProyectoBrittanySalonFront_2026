'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AlertService } from '@/components/common/AlertService';

import InventoryForm from '@/components/forms/InventoryForm';
import { InventoryService } from '@/services/inventory.service';
import type { Inventory } from '@/models/Inventory';

export default function EditInventoryPage() {
  const router = useRouter();
  const params = useParams();
  const inventoryId = params.id as string;

  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadInventory = async () => {
      try {
        const data = await InventoryService.getById(Number(inventoryId));
        setInventory(data);
      } catch (error) {
        console.error('Error cargando inventario:', error);
        AlertService.error('Error al cargar el inventario');
      } finally {
        setLoading(false);
      }
    };

    loadInventory();
  }, [inventoryId]);

  const handleSuccess = () => {
    setTimeout(() => {
      router.push('/inventories');
    }, 2000);
  };

  const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    // Igual que tu patrón
    const hasChanges = (window as any).__formHasChanges?.();

    if (hasChanges) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si vuelves, los datos ingresados se perderán',
        'Sí, volver',
        'No, continuar editando'
      );

      if (result) router.push('/inventories');
    } else {
      router.push('/inventories');
    }
  };

  if (loading) return <div className="container py-5">Cargando...</div>;
  if (!inventory) return <div className="container py-5">Inventario no encontrado</div>;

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

        <InventoryForm mode="edit" initialData={inventory} onSuccess={handleSuccess} onCancel={() => router.push('/inventories')} />
      </main>

      <Footer />
    </>
  );
}