'use client';

import { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { CreateProductRequest, UpdateProductRequest, Product } from '@/models/Product';
import { ProductService } from '@/services/product.service';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface ProductFormProps {
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
  onCancel?: () => void;
  productId?: number;
  initialData?: Product;
  mode?: 'create' | 'edit';
}

export default function ProductForm({ 
  onSuccess, 
  onError, 
  onCancel,
  productId, 
  initialData,
  mode = 'create' 
}: ProductFormProps) {
  const [formData, setFormData] = useState<CreateProductRequest | UpdateProductRequest>({
    productName: '',
    productDescription: '',
    price: 0,
    image: undefined,
    expirationDate: '',
    ...(mode === 'edit' && { isActive: true }),
  });

  const [initialFormData, setInitialFormData] = useState<CreateProductRequest | UpdateProductRequest>({
    productName: '',
    productDescription: '',
    price: 0,
    image: undefined,
    expirationDate: '',
    ...(mode === 'edit' && { isActive: true }),
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [initialImagePreview, setInitialImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Cargar datos iniciales si es modo edición
  useEffect(() => {
    if (mode === 'edit' && initialData) {
      const initData = {
        productName: initialData.productName,
        productDescription: initialData.productDescription || '',
        price: initialData.price,
        image: undefined,
        expirationDate: initialData.expirationDate || '',
        isActive: initialData.isActive || true,
      };
      setFormData(initData);
      setInitialFormData(initData);

      if (initialData.imageUrl) {
        setImagePreview(initialData.imageUrl);
        setInitialImagePreview(initialData.imageUrl);
      }
    }
  }, [mode, initialData]);

  // Detectar cambios en el formulario
  useEffect(() => {
    const hasChanges = 
      formData.productName !== initialFormData.productName ||
      formData.productDescription !== initialFormData.productDescription ||
      formData.price !== initialFormData.price ||
      formData.expirationDate !== initialFormData.expirationDate ||
      imagePreview !== initialImagePreview;
    
    setIsDirty(hasChanges);
  }, [formData, imagePreview, initialFormData, initialImagePreview]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'price' ? parseFloat(value) || 0 : value,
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
      if (mode === 'edit' && productId) {
        await ProductService.updateProduct(productId, formData as UpdateProductRequest);
        onSuccess?.('Producto actualizado exitosamente');
      } else {
        await ProductService.createProduct(formData as CreateProductRequest);
        onSuccess?.('Producto creado exitosamente');
        // Solo limpiar en modo crear
        handleReset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : `Error al ${mode === 'edit' ? 'actualizar' : 'crear'} producto`;
      onError?.(message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      productName: '',
      productDescription: '',
      price: 0,
      image: undefined,
      expirationDate: '',
    });
    setImageFile(null);
    setImagePreview('');
    
    // Limpiar el input de archivo
    const fileInput = document.getElementById('imageUrl') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
    setIsDirty(false);
  };

  const handleCancel = async () => {
    if (isDirty) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si cancelas, los cambios no guardados se perderán',
        'Sí, cancelar',
        'No, continuar editando'
      );
      
      if (result) {
        onCancel?.();
      }
    } else {
      onCancel?.();
    }
  };

  // Exponer función para verificar cambios (usado por el botón volver)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__formHasChanges = () => isDirty;
      (window as any).__confirmCancel = handleCancel;
    }
  }, [isDirty]);

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-lg">
            <div className={`card-header ${mode === 'edit' ? 'bg-warning text-dark' : 'card-header-pink'}`}>
              <h3 className="card-title mb-0">
                {mode === 'edit' ? (
                  <>
                    <i className="bi bi-pencil me-2"></i>
                    Editar Producto
                  </>
                ) : (
                  'Crear Nuevo Producto'
                )}
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="productName" className="form-label">
                    Nombre del Producto <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="productName"
                    name="productName"
                    value={formData.productName}
                    onChange={handleChange}
                    placeholder="Ej: Shampoo anticaída"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="productDescription" className="form-label">
                    Descripción
                  </label>
                  <textarea
                    className="form-control"
                    id="productDescription"
                    name="productDescription"
                    value={formData.productDescription}
                    onChange={handleChange}
                    placeholder="Descripción del producto"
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
                    <label htmlFor="expirationDate" className="form-label">
                      Fecha de Expiración
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      id="expirationDate"
                      name="expirationDate"
                      value={formData.expirationDate}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="imageUrl" className="form-label">
                    Imagen del Producto
                  </label>
                  <input
                    type="file"
                    className="form-control"
                    id="imageUrl"
                    name="imageUrl"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  {mode === 'edit' && (
                    <small className="text-muted d-block mt-1">
                      Dejar vacío para mantener la imagen actual
                    </small>
                  )}
                  
                  {imagePreview && (
                    <div className="mt-3">
                      <small className="text-muted d-block mb-2">
                        {formData.image ? 'Nueva imagen:' : mode === 'edit' ? 'Imagen actual:' : 'Vista previa:'}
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
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCancel}
                  >
                    <i className="bi bi-x-circle me-2"></i>
                    Cancelar
                  </button>
                  {mode === 'create' && (
                    <button 
                      type="button" 
                      className="btn btn-outline-secondary"
                      onClick={handleReset}
                      disabled={loading}
                    >
                      <i className="bi bi-arrow-clockwise me-2"></i>
                      Limpiar
                    </button>
                  )}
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
                        {mode === 'edit' ? 'Actualizando...' : 'Creando...'}
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check-circle me-2"></i>
                        {mode === 'edit' ? 'Guardar Cambios' : 'Crear Producto'}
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
  );
}
