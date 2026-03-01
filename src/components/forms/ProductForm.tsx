'use client';

import { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { CreateProductRequest, UpdateProductRequest, Product } from '@/models/Product';
import { Category } from '@/models/Category';
import { ProductService } from '@/services/product.service';
import { CategoryService } from '@/services/category.service';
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
  const [categories, setCategories] = useState<Category[]>([]);
  const [touched, setTouched] = useState<{[key: string]: boolean}>({});
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({});

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await CategoryService.getAllCategories(true);
        setCategories(data);
      } catch (error) {
        AlertService.error('Error', 'No se pudieron cargar las categorías');
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      let formattedExpirationDate = '';
      if (initialData.expirationDate) {
        const date = new Date(initialData.expirationDate);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          formattedExpirationDate = `${year}-${month}-${day}`;
        }
      }

      const initData = {
        productName: initialData.productName,
        productDescription: initialData.productDescription || '',
        price: initialData.price,
        image: undefined,
        expirationDate: formattedExpirationDate,
        categoryId: initialData.categoryId,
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

  useEffect(() => {
    const hasChanges = 
      formData.productName !== initialFormData.productName ||
      formData.productDescription !== initialFormData.productDescription ||
      formData.price !== initialFormData.price ||
      formData.expirationDate !== initialFormData.expirationDate ||
      formData.categoryId !== initialFormData.categoryId ||
      imagePreview !== initialImagePreview;
    
    setIsDirty(hasChanges);
  }, [formData, imagePreview, initialFormData, initialImagePreview]);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name === 'price') {
      const numValue = value.replace(/[^0-9]/g, ''); 
      const priceValue = numValue === '' ? 0 : parseInt(numValue);
      setFormData((prev) => ({ ...prev, [name]: priceValue }));
    } else if (name === 'categoryId') {
      setFormData((prev) => ({ ...prev, [name]: value ? parseInt(value) : undefined }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    
    setTouched((prev) => ({ ...prev, [name]: true }));
    
    validateField(name, value);
  };

  const hasSpecialCharacters = (text: string): boolean => {
    const specialCharsRegex = /[<>{}[\]|\\^~`?!@#$%&*()+=]/;
    return specialCharsRegex.test(text);
  };

  const validateField = (name: string, value: any) => {
    const errors: {[key: string]: string} = { ...validationErrors };
    
    if (name === 'productName') {
      if (!value.trim()) {
        errors.productName = 'El nombre es obligatorio';
      } else if (hasSpecialCharacters(value)) {
        errors.productName = 'El nombre no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
      } else {
        delete errors.productName;
      }
    }
    
    if (name === 'productDescription' && value) {
      if (hasSpecialCharacters(value)) {
        errors.productDescription = 'La descripción no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
      } else {
        delete errors.productDescription;
      }
    } else if (name === 'productDescription' && !value) {
      delete errors.productDescription;
    }
    
    if (name === 'price' && (!value || value === 0)) {
      errors.price = 'El precio es obligatorio y debe ser mayor a 0';
    } else if (name === 'price') {
      delete errors.price;
    }
    
    if (name === 'categoryId' && !value) {
      errors.categoryId = 'La categoría es obligatoria';
    } else if (name === 'categoryId') {
      delete errors.categoryId;
    }
    
    if (name === 'expirationDate' && value) {
      const selectedDate = new Date(value + 'T00:00:00');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate.getTime() <= today.getTime()) {
        errors.expirationDate = 'La fecha debe ser posterior a hoy';
      } else {
        delete errors.expirationDate;
      }
    }
    
    setValidationErrors(errors);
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

    setTouched({
      productName: true,
      price: true,
      categoryId: true,
      expirationDate: true,
      productDescription: true,
    });

    const errors: {[key: string]: string} = {};
    
    if (!formData.productName.trim()) {
      errors.productName = 'El nombre es obligatorio';
    } else if (hasSpecialCharacters(formData.productName)) {
      errors.productName = 'El nombre no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
    }
    
    if (formData.productDescription && hasSpecialCharacters(formData.productDescription)) {
      errors.productDescription = 'La descripción no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
    }
    
    if (!formData.price || formData.price === 0) {
      errors.price = 'El precio es obligatorio y debe ser mayor a 0';
    }
    
    if (!formData.categoryId) {
      errors.categoryId = 'La categoría es obligatoria';
    }
    
    if (formData.expirationDate) {
      const selectedDate = new Date(formData.expirationDate + 'T00:00:00');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate.getTime() <= today.getTime()) {
        errors.expirationDate = 'La fecha debe ser posterior a hoy';
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      await AlertService.error('Error de validación', 'Por favor completa todos los campos obligatorios correctamente');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'edit' && productId) {
        await ProductService.updateProduct(productId, formData as UpdateProductRequest);
        onSuccess?.('Producto actualizado exitosamente');
      } else {
        await ProductService.createProduct(formData as CreateProductRequest);
        onSuccess?.('Producto creado exitosamente');
       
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
                    className={`form-control ${touched.productName && validationErrors.productName ? 'is-invalid' : ''} ${touched.productName && !validationErrors.productName && formData.productName ? 'is-valid' : ''}`}
                    id="productName"
                    name="productName"
                    value={formData.productName}
                    onChange={handleChange}
                    onBlur={() => setTouched(prev => ({ ...prev, productName: true }))}
                    placeholder="Ej: Shampoo anticaída"
                    required
                  />
                  {touched.productName && validationErrors.productName && (
                    <div className="invalid-feedback">{validationErrors.productName}</div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="productDescription" className="form-label">
                    Descripción
                  </label>
                  <textarea
                    className={`form-control ${touched.productDescription && validationErrors.productDescription ? 'is-invalid' : ''} ${touched.productDescription && !validationErrors.productDescription && formData.productDescription ? 'is-valid' : ''}`}
                    id="productDescription"
                    name="productDescription"
                    value={formData.productDescription}
                    onChange={handleChange}
                    onBlur={() => setTouched(prev => ({ ...prev, productDescription: true }))}
                    placeholder="Descripción del producto"
                    rows={3}
                  />
                  {touched.productDescription && validationErrors.productDescription && (
                    <div className="invalid-feedback">{validationErrors.productDescription}</div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="categoryId" className="form-label">
                    Categoría <span className="text-danger">*</span>
                  </label>
                  <select
                    className={`form-select ${touched.categoryId && validationErrors.categoryId ? 'is-invalid' : ''} ${touched.categoryId && !validationErrors.categoryId && formData.categoryId ? 'is-valid' : ''}`}
                    id="categoryId"
                    name="categoryId"
                    value={formData.categoryId || ''}
                    onChange={handleChange}
                    onBlur={() => setTouched(prev => ({ ...prev, categoryId: true }))}
                    required
                  >
                    <option value="">Seleccionar categoría</option>
                    {categories.map((category) => (
                      <option key={category.categoryId} value={category.categoryId}>
                        {category.categoryName}
                      </option>
                    ))}
                  </select>
                  {touched.categoryId && validationErrors.categoryId && (
                    <div className="invalid-feedback">{validationErrors.categoryId}</div>
                  )}
                  {categories.length === 0 && (
                    <small className="text-muted d-block mt-1">
                      No hay categorías disponibles. <a href="/categories/create" target="_blank">Crear una</a>
                    </small>
                  )}
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label htmlFor="price" className="form-label">
                      Precio <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">₡</span>
                      <input
                        type="text"
                        className={`form-control ${touched.price && validationErrors.price ? 'is-invalid' : ''} ${touched.price && !validationErrors.price && formData.price > 0 ? 'is-valid' : ''}`}
                        id="price"
                        name="price"
                        value={formData.price === 0 ? '' : formData.price}
                        onChange={handleChange}
                        onBlur={() => setTouched(prev => ({ ...prev, price: true }))}
                        placeholder="0"
                        required
                      />
                      {touched.price && validationErrors.price && (
                        <div className="invalid-feedback">{validationErrors.price}</div>
                      )}
                    </div>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="expirationDate" className="form-label">
                      Fecha de Expiración
                    </label>
                    <input
                      type="date"
                      className={`form-control ${touched.expirationDate && validationErrors.expirationDate ? 'is-invalid' : ''} ${touched.expirationDate && !validationErrors.expirationDate && formData.expirationDate ? 'is-valid' : ''}`}
                      id="expirationDate"
                      name="expirationDate"
                      value={formData.expirationDate}
                      onChange={handleChange}
                      onBlur={() => setTouched(prev => ({ ...prev, expirationDate: true }))}
                    />
                    {touched.expirationDate && validationErrors.expirationDate && (
                      <div className="invalid-feedback">{validationErrors.expirationDate}</div>
                    )}
                    <small className="text-muted">La fecha debe ser posterior a hoy</small>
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
