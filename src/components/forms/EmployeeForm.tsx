'use client';

import { useState, FormEvent, ChangeEvent } from 'react';
import { CreateEmployeeRequest } from '@/models/Employee';
import { EmployeeService } from '@/services/employee.service';
import 'bootstrap/dist/css/bootstrap.min.css';

interface EmployeeFormProps {
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
}

export default function EmployeeForm({ onSuccess, onError }: EmployeeFormProps) {
  const [formData, setFormData] = useState<CreateEmployeeRequest>({
    name: '',
    email: '',
    phone: '',
    password: '',
    specialty: '',
    imageUrl: '',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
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
      await EmployeeService.createEmployee(formData);
      onSuccess?.('Empleado creado exitosamente');
      
      // Limpiar formulario
      setFormData({
        name: '',
        email: '',
        phone: '',
        password: '',
        specialty: '',
        imageUrl: '',
      });
      setImageFile(null);
      setImagePreview('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al crear empleado';
      onError?.(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <div className="card shadow-lg">
            <div className="card-header card-header-pink">
              <h3 className="card-title mb-0">Crear Nuevo Empleado</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="name" className="form-label">Nombre <span className="text-danger">*</span></label>
                  <input type="text"  className="form-control" id="name" name="name" value={formData.name} onChange={handleChange}
                    placeholder="Ej: Tú nombre"/>
                </div>

                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Email 
                    <span className="text-danger">*</span></label>
                  <input
                    type="email"
                    className="form-control"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Ej: luisrivera@gmail.com"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="phone" className="form-label">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    className="form-control"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Ej: 66573828"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="password" className="form-label">
                    Contraseña <span className="text-danger">*</span>
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Ingrese la contraseña"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="specialty" className="form-label">
                    Especialidad
                  </label>
                  <select
                    className="form-select"
                    id="specialty"
                    name="specialty"
                    value={formData.specialty}
                    onChange={handleChange}>
                    <option value="">Seleccionar especialidad</option>
                    <option value="Peluquería">Peluquería</option>
                    <option value="Manicura">Manicura</option>
                    <option value="Pedicura">Pedicura</option>
                    <option value="Masajes">Masajes</option>
                    <option value="Faciales">Faciales</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label htmlFor="imageUrl" className="form-label">
                    Foto del Empleado
                  </label>
                  <input
                    type="file"
                    className="form-control"
                    id="imageUrl"
                    name="imageUrl"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  
                  {imagePreview && (
                    <div className="mt-3">
                      <small className="text-muted d-block mb-2">Vista previa:</small>
                      <img
                        src={imagePreview}
                        alt="Vista previa"
                        className="img-thumbnail"
                        style={{ maxWidth: '200px', maxHeight: '200px' }}
                      />
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="submit"
                    className="btn btn-primary flex-grow-1"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Creando...
                      </>
                    ) : (
                      'Crear Empleado'
                    )}
                  </button>
                  <button type="reset" className="btn btn-secondary">
                    Limpiar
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
