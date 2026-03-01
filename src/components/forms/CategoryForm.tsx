'use client';

import { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { CreateCategoryRequest, UpdateCategoryRequest, Category } from '@/models/Category';
import { CategoryService } from '@/services/category.service';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface CategoryFormProps {
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
  onCancel?: () => void;
  categoryId?: number;
  initialData?: Category;
  mode?: 'create' | 'edit';
}

export default function CategoryForm({ 
  onSuccess, 
  onError, 
  onCancel,
  categoryId, 
  initialData,
  mode = 'create' 
}: CategoryFormProps) {
  const [formData, setFormData] = useState<CreateCategoryRequest | UpdateCategoryRequest>({
    categoryName: '',
    categoryDescription: '',
    ...(mode === 'edit' && { isActive: true }),
  });

  const [initialFormData, setInitialFormData] = useState<CreateCategoryRequest | UpdateCategoryRequest>({
    categoryName: '',
    categoryDescription: '',
    ...(mode === 'edit' && { isActive: true }),
  });

  const [loading, setLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [touched, setTouched] = useState<{[key: string]: boolean}>({});
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({});

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      const initData = {
        categoryName: initialData.categoryName,
        categoryDescription: initialData.categoryDescription || '',
        isActive: initialData.isActive || true,
      };
      setFormData(initData);
      setInitialFormData(initData);
    }
  }, [mode, initialData]);

  useEffect(() => {
    const hasChanges = 
      formData.categoryName !== initialFormData.categoryName ||
      formData.categoryDescription !== initialFormData.categoryDescription;
    
    setIsDirty(hasChanges);
  }, [formData, initialFormData]);

  const hasSpecialCharacters = (text: string): boolean => {
    const specialCharsRegex = /[<>{}[\]|\\^~`?!@#$%&*()+=]/;
    return specialCharsRegex.test(text);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setTouched((prev) => ({ ...prev, [name]: true }));
    
    validateField(name, value);
  };

  const validateField = (name: string, value: any) => {
    const errors: {[key: string]: string} = { ...validationErrors };
    
    if (name === 'categoryName') {
      if (!value.trim()) {
        errors.categoryName = 'El nombre es obligatorio';
      } else if (hasSpecialCharacters(value)) {
        errors.categoryName = 'El nombre no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
      } else {
        delete errors.categoryName;
      }
    }
    
    if (name === 'categoryDescription' && value) {
      if (hasSpecialCharacters(value)) {
        errors.categoryDescription = 'La descripción no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
      } else {
        delete errors.categoryDescription;
      }
    } else if (name === 'categoryDescription' && !value) {
      delete errors.categoryDescription;
    }
    
    setValidationErrors(errors);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setTouched({
      categoryName: true,
      categoryDescription: true,
    });

    const errors: {[key: string]: string} = {};
    
    if (!formData.categoryName.trim()) {
      errors.categoryName = 'El nombre de la categoría es obligatorio';
    } else if (hasSpecialCharacters(formData.categoryName)) {
      errors.categoryName = 'El nombre no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
    }
    
    if (formData.categoryDescription && hasSpecialCharacters(formData.categoryDescription)) {
      errors.categoryDescription = 'La descripción no puede contener caracteres especiales como ? ! @ # $ % & * ( ) + = < > { } [ ] | \\ ^ ~ `';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      await AlertService.error('Error de validación', 'Por favor completa todos los campos correctamente');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'edit' && categoryId) {
        await CategoryService.updateCategory(categoryId, formData as UpdateCategoryRequest);
        onSuccess?.('Categoría actualizada exitosamente');
      } else {
        await CategoryService.createCategory(formData as CreateCategoryRequest);
        onSuccess?.('Categoría creada exitosamente');
       
        handleReset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : `Error al ${mode === 'edit' ? 'actualizar' : 'crear'} categoría`;
      onError?.(message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      categoryName: '',
      categoryDescription: '',
    });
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
                    Editar Categoría
                  </>
                ) : (
                  'Crear Nueva Categoría'
                )}
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="categoryName" className="form-label">
                    Nombre de la Categoría <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control ${touched.categoryName && validationErrors.categoryName ? 'is-invalid' : ''} ${touched.categoryName && !validationErrors.categoryName && formData.categoryName ? 'is-valid' : ''}`}
                    id="categoryName"
                    name="categoryName"
                    value={formData.categoryName}
                    onChange={handleChange}
                    onBlur={() => setTouched(prev => ({ ...prev, categoryName: true }))}
                    placeholder="Ej: Champús, Cremas, etc."
                    required
                    maxLength={50}
                  />
                  {touched.categoryName && validationErrors.categoryName && (
                    <div className="invalid-feedback">{validationErrors.categoryName}</div>
                  )}
                  <small className="text-muted">Máximo 50 caracteres</small>
                </div>

                <div className="mb-3">
                  <label htmlFor="categoryDescription" className="form-label">
                    Descripción
                  </label>
                  <textarea
                    className={`form-control ${touched.categoryDescription && validationErrors.categoryDescription ? 'is-invalid' : ''} ${touched.categoryDescription && !validationErrors.categoryDescription && formData.categoryDescription ? 'is-valid' : ''}`}
                    id="categoryDescription"
                    name="categoryDescription"
                    value={formData.categoryDescription}
                    onChange={handleChange}
                    onBlur={() => setTouched(prev => ({ ...prev, categoryDescription: true }))}
                    placeholder="Descripción de la categoría"
                    rows={4}
                    maxLength={255}
                  />
                  {touched.categoryDescription && validationErrors.categoryDescription && (
                    <div className="invalid-feedback">{validationErrors.categoryDescription}</div>
                  )}
                  <small className="text-muted">Máximo 255 caracteres</small>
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
                    disabled={loading || !formData.categoryName.trim()}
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
                        {mode === 'edit' ? 'Guardar Cambios' : 'Crear Categoría'}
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
