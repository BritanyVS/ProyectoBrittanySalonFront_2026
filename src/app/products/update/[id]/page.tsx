'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import ProductForm from '@/components/forms/ProductForm';
import { ProductService } from '@/services/product.service';
import { Product } from '@/models/Product';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { AlertService } from '@/components/common/AlertService';

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        const data = await ProductService.getProductById(Number(productId));
        setProduct(data);
      } catch (error) {
        console.error('Error cargando producto:', error);
        await AlertService.error('Error', 'No se pudo cargar el producto');
        router.push('/products');
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [productId, router]);

  const handleSuccess = async (message: string) => {
    await AlertService.success('¡Éxito!', message, 2000);
    setTimeout(() => {
      router.push('/products');
    }, 2000);
  };

  const handleError = async (error: string) => {
    await AlertService.error('Error al actualizar producto', error);
  };

  const handleCancel = () => {
    router.push('/products');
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
        router.push('/products');
      }
    } else {
      router.push('/products');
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
          <p className="mt-3">Cargando producto...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Navbar />
        <div className="container py-5">
          <div className="alert alert-warning">Producto no encontrado</div>
          <a href="/products" className="btn btn-secondary">
            <i className="bi bi-arrow-left me-2"></i>
            Volver a Productos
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

        <ProductForm
          mode="edit"
          productId={Number(productId)}
          initialData={product}
          onSuccess={handleSuccess}
          onError={handleError}
          onCancel={handleCancel}
        />
      </main>

      <Footer />
    </>
  );
}
