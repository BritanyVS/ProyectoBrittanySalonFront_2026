'use client';

import { useEffect, useState, FormEvent, ChangeEvent } from 'react';
import type { InventoryCreateDto } from '@/models/Inventory';
import type { Product } from '@/models/Product';
import { InventoryService, HttpError } from '@/services/inventory.service';
import { ProductService } from '@/services/product.service';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface InventoryFormProps {
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
  onCancel?: () => void;
}

export default function InventoryForm({ onSuccess, onError, onCancel }: InventoryFormProps) {
  const [formData, setFormData] = useState<InventoryCreateDto>({
    productId: 0,
    quantity: 0,
    minimumStock: 0,
    maximumStock: 0,
    location: '',
    notes: '',
    // lastUpdatedAt: undefined, // opcional
  });

  const [initialFormData, setInitialFormData] = useState<InventoryCreateDto>({
    productId: 0,
    quantity: 0,
    minimumStock: 0,
    maximumStock: 0,
    location: '',
    notes: '',
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

  // Cargar productos
  useEffect(() => {
    const loadProducts = async () => {
      try {
        // ✅ AJUSTA ESTA LÍNEA según tu service real:
        // Ejemplos comunes:
        // const data = await ProductService.getAllProducts(true);
        // const data = await ProductService.getAllActiveProducts();
        // const data = await ProductService.getAllProducts();
        const data = await ProductService.getAllProducts(true);

        setProducts(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error al cargar productos:', error);
        AlertService.error('Error', 'No se pudieron cargar los productos');
      }
    };

    loadProducts();
  }, []);

  // detectar cambios
  useEffect(() => {
    const hasChanges =
      formData.productId !== initialFormData.productId ||
      formData.quantity !== initialFormData.quantity ||
      formData.minimumStock !== initialFormData.minimumStock ||
      formData.maximumStock !== initialFormData.maximumStock ||
      (formData.location ?? '') !== (initialFormData.location ?? '') ||
      (formData.notes ?? '') !== (initialFormData.notes ?? '');

    setIsDirty(hasChanges);
  }, [formData, initialFormData]);

  const validateField = (name: string, value: any) => {
    const errors: { [key: string]: string } = { ...validationErrors };

    // productId
    if (name === 'productId' && (!value || Number(value) <= 0)) {
      errors.productId = 'El producto es obligatorio';
    } else if (name === 'productId') {
      delete errors.productId;
    }

    // quantity
    if (name === 'quantity') {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) errors.quantity = 'La cantidad debe ser 0 o mayor';
      else delete errors.quantity;
    }

    // minimumStock
    if (name === 'minimumStock') {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) errors.minimumStock = 'El mínimo debe ser 0 o mayor';
      else delete errors.minimumStock;
    }

    // maximumStock
    if (name === 'maximumStock') {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) errors.maximumStock = 'El máximo debe ser 0 o mayor';
      else delete errors.maximumStock;
    }

    // regla: max >= min
    const min = name === 'minimumStock' ? Number(value) : Number(formData.minimumStock);
    const max = name === 'maximumStock' ? Number(value) : Number(formData.maximumStock);

    if (Number.isFinite(min) && Number.isFinite(max) && max < min) {
      errors.maximumStock = 'El máximo debe ser mayor o igual al mínimo';
    } else {
      // solo quitamos el error si era por esta regla
      if (errors.maximumStock === 'El máximo debe ser mayor o igual al mínimo') {
        delete errors.maximumStock;
      }
    }

    setValidationErrors(errors);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    if (name === 'productId') {
      const parsed = value ? parseInt(value) : 0;
      setFormData((prev) => ({ ...prev, productId: parsed }));
      setTouched((prev) => ({ ...prev, productId: true }));
      validateField(name, parsed);
      return;
    }

    // números
    if (name === 'quantity' || name === 'minimumStock' || name === 'maximumStock') {
      const numeric = value === '' ? 0 : parseInt(value.replace(/[^0-9]/g, ''), 10);
      const safe = Number.isFinite(numeric) ? numeric : 0;

      setFormData((prev) => ({ ...prev, [name]: safe }));
      setTouched((prev) => ({ ...prev, [name]: true }));
      validateField(name, safe);
      return;
    }

    // texto
    setFormData((prev) => ({ ...prev, [name]: value }));
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, value);
  };

  const handleReset = () => {
    const resetData: InventoryCreateDto = {
      productId: 0,
      quantity: 0,
      minimumStock: 0,
      maximumStock: 0,
      location: '',
      notes: '',
    };

    setFormData(resetData);
    setInitialFormData(resetData);
    setTouched({});
    setValidationErrors({});
    setIsDirty(false);
  };

  const handleCancel = async () => {
    if (isDirty) {
      const result = await AlertService.confirm(
        '¿Estás seguro?',
        'Si cancelas, los cambios no guardados se perderán',
        'Sí, cancelar',
        'No, continuar'
      );

      if (result) onCancel?.();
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setTouched({
      productId: true,
      quantity: true,
      minimumStock: true,
      maximumStock: true,
      location: true,
      notes: true,
    });

    const errors: { [key: string]: string } = {};

    if (!formData.productId || formData.productId <= 0) errors.productId = 'El producto es obligatorio';
    if (formData.quantity < 0) errors.quantity = 'La cantidad debe ser 0 o mayor';
    if (formData.minimumStock < 0) errors.minimumStock = 'El mínimo debe ser 0 o mayor';
    if (formData.maximumStock < 0) errors.maximumStock = 'El máximo debe ser 0 o mayor';
    if (formData.maximumStock < formData.minimumStock) errors.maximumStock = 'El máximo debe ser mayor o igual al mínimo';

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      await AlertService.error('Error de validación', 'Por favor completa los campos obligatorios correctamente');
      return;
    }

    setLoading(true);
    try {
      // opcional: si quieres forzar fecha desde el front
      // const payload = { ...formData, lastUpdatedAt: new Date().toISOString() };
      await InventoryService.create(formData);

      onSuccess?.('Inventario creado exitosamente');
      handleReset();
    } catch (error) {
      // Si viene de tu HttpError con status 409, puedes mostrar algo más específico
      let msg = 'Error al crear inventario';

      if (error instanceof HttpError) {
        msg = error.message;
        if (error.status === 409) {
          msg = error.message || 'Ya existe un inventario para ese producto';
        }
      } else if (error instanceof Error) {
        msg = error.message;
      }

      onError?.(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-lg">
            <div className="card-header card-header-pink">
              <h3 className="card-title mb-0">Registrar Inventario</h3>
            </div>

            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                {/* Producto */}
                <div className="mb-3">
                  <label htmlFor="productId" className="form-label">
                    Producto <span className="text-danger">*</span>
                  </label>
                  <select
                    className={`form-select ${
                      touched.productId && validationErrors.productId ? 'is-invalid' : ''
                    } ${
                      touched.productId && !validationErrors.productId && formData.productId > 0 ? 'is-valid' : ''
                    }`}
                    id="productId"
                    name="productId"
                    value={formData.productId || 0}
                    onChange={handleChange}
                    onBlur={() => setTouched((prev) => ({ ...prev, productId: true }))}
                    required
                  >
                    <option value={0}>Seleccionar producto</option>
                    {products.map((p) => (
                      <option key={p.productId} value={p.productId}>
                        {p.productName}
                      </option>
                    ))}
                  </select>

                  {touched.productId && validationErrors.productId && (
                    <div className="invalid-feedback">{validationErrors.productId}</div>
                  )}

                  {products.length === 0 && (
                    <small className="text-muted d-block mt-1">
                      No hay productos disponibles. <a href="/products/create" target="_blank">Crear uno</a>
                    </small>
                  )}
                </div>

                {/* Stocks */}
                <div className="row">
                  <div className="col-md-4 mb-3">
                    <label htmlFor="quantity" className="form-label">
                      Cantidad <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className={`form-control ${
                        touched.quantity && validationErrors.quantity ? 'is-invalid' : ''
                      } ${
                        touched.quantity && !validationErrors.quantity ? 'is-valid' : ''
                      }`}
                      id="quantity"
                      name="quantity"
                      value={formData.quantity === 0 ? '' : formData.quantity}
                      onChange={handleChange}
                      onBlur={() => setTouched((prev) => ({ ...prev, quantity: true }))}
                      placeholder="0"
                      required
                    />
                    {touched.quantity && validationErrors.quantity && (
                      <div className="invalid-feedback">{validationErrors.quantity}</div>
                    )}
                  </div>

                  <div className="col-md-4 mb-3">
                    <label htmlFor="minimumStock" className="form-label">
                      Stock Mínimo <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className={`form-control ${
                        touched.minimumStock && validationErrors.minimumStock ? 'is-invalid' : ''
                      } ${
                        touched.minimumStock && !validationErrors.minimumStock ? 'is-valid' : ''
                      }`}
                      id="minimumStock"
                      name="minimumStock"
                      value={formData.minimumStock === 0 ? '' : formData.minimumStock}
                      onChange={handleChange}
                      onBlur={() => setTouched((prev) => ({ ...prev, minimumStock: true }))}
                      placeholder="0"
                      required
                    />
                    {touched.minimumStock && validationErrors.minimumStock && (
                      <div className="invalid-feedback">{validationErrors.minimumStock}</div>
                    )}
                  </div>

                  <div className="col-md-4 mb-3">
                    <label htmlFor="maximumStock" className="form-label">
                      Stock Máximo <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className={`form-control ${
                        touched.maximumStock && validationErrors.maximumStock ? 'is-invalid' : ''
                      } ${
                        touched.maximumStock && !validationErrors.maximumStock ? 'is-valid' : ''
                      }`}
                      id="maximumStock"
                      name="maximumStock"
                      value={formData.maximumStock === 0 ? '' : formData.maximumStock}
                      onChange={handleChange}
                      onBlur={() => setTouched((prev) => ({ ...prev, maximumStock: true }))}
                      placeholder="0"
                      required
                    />
                    {touched.maximumStock && validationErrors.maximumStock && (
                      <div className="invalid-feedback">{validationErrors.maximumStock}</div>
                    )}
                  </div>
                </div>

                {/* Ubicación */}
                <div className="mb-3">
                  <label htmlFor="location" className="form-label">
                    Ubicación
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="location"
                    name="location"
                    value={formData.location ?? ''}
                    onChange={handleChange}
                    placeholder="Ej: Bodega A - Estante 2"
                  />
                </div>

                {/* Notas */}
                <div className="mb-3">
                  <label htmlFor="notes" className="form-label">
                    Notas
                  </label>
                  <textarea
                    className="form-control"
                    id="notes"
                    name="notes"
                    value={formData.notes ?? ''}
                    onChange={handleChange}
                    placeholder="Notas del inventario"
                    rows={3}
                  />
                </div>

                {/* Botones */}
                <div className="d-flex gap-2 justify-content-end">
                  <button type="button" className="btn btn-secondary" onClick={handleCancel}>
                    <i className="bi bi-x-circle me-2"></i>
                    Cancelar
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={handleReset}
                    disabled={loading}
                  >
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Limpiar
                  </button>

                  <button type="submit" className="btn btn-success" disabled={loading}>
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Creando...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check-circle me-2"></i>
                        Registrar Inventario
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
