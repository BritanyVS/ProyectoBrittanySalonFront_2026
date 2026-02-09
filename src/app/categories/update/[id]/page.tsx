'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import CategoryForm from '@/components/forms/CategoryForm';
import { CategoryService } from '@/services/category.service';
import { Category } from '@/models/Category';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { AlertService } from '@/components/common/AlertService';

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const categoryId = params.id as string;

  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCategory = async () => {
      try {
        const data = await CategoryService.getCategoryById(Number(categoryId));
        setCategory(data);
      } catch (error) {
        console.error('Error cargando categoría:', error);
        await AlertService.error('Error', 'No se pudo cargar la categoría');
        router.push('/categories');
      } finally {
        setLoading(false);
      }
    };

    loadCategory();
  }, [categoryId, router]);

  const handleSuccess = async (message: string) => {
    await AlertService.success('¡Éxito!', message, 2000);
    setTimeout(() => {
      router.push('/categories');
    }, 2000);
  };

  const handleError = async (error: string) => {
    await AlertService.error('Error al actualizar categoría', error);
  };

  const handleCancel = () => {
    router.push('/categories');
  };

  const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    const hasChanges = (window as any).__formHasChanges?.();

    if (hasChanges) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si vuelves, los cambios no guardados se perderán',
        'Sí, volver',
        'No, continuar editando'
      );

      if (result) {
        router.push('/categories');
      }
    } else {
      router.push('/categories');
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container py-5 text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
          <p className="mt-3">Cargando categoría...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (!category) {
    return (
      <>
        <Navbar />
        <div className="container py-5">
          <div className="alert alert-warning">Categoría no encontrada</div>
          <a href="/categories" className="btn btn-secondary">
            <i className="bi bi-arrow-left me-2"></i>
            Volver a Categorías
          </a>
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

        <CategoryForm
          mode="edit"
          categoryId={Number(categoryId)}
          initialData={category}
          onSuccess={handleSuccess}
          onError={handleError}
          onCancel={handleCancel}
        />
      </main>

      <Footer />
    </>
  );
}
