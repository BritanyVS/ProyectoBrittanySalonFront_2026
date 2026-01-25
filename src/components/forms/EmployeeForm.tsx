'use client';

import { useState, FormEvent, ChangeEvent, useEffect } from 'react';
import { CreateEmployeeRequest, UpdateEmployeeRequest, Employee } from '@/models/Employee';
import { EmployeeService } from '@/services/employee.service';
import Swal from 'sweetalert2';
import 'bootstrap/dist/css/bootstrap.min.css';

interface EmployeeFormProps {
  mode: 'create' | 'edit';
  initialData?: Employee;
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
}

export default function EmployeeForm({ mode = 'create', initialData, onSuccess, onError }: EmployeeFormProps) {
  const [formData, setFormData] = useState<CreateEmployeeRequest & { id?: number }>({
    name: '',
    email: '',
    phone: 0, 
    password: '',
    specialty: '',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      setFormData({
        id: initialData.employeeId,
        name: initialData.name,
        email: initialData.email,
        phone: initialData.phone || 0,
        password: '',
        specialty: initialData.specialty || '',
      });
      if (initialData.imageUrl) {
        setImagePreview(initialData.imageUrl);
      }
    }
  }, [mode, initialData]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^\d{8}$/;
  const validStartDigits = ['2', '4', '5', '6', '7', '8'];

  return phoneRegex.test(phone) && validStartDigits.includes(phone.charAt(0));
};


  const validatePassword = (password: string): boolean => {
  const minLength = password.length >= 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  return minLength && hasUpperCase && hasSpecialChar;
};


  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Campo Requerido',
        text: 'Por favor ingrese el nombre del empleado',
        confirmButtonText: 'Aceptar',
      });
      return false;
    }

    if (formData.name.trim().length < 3) {
      Swal.fire({
        icon: 'warning',
        title: 'Nombre Inválido',
        text: 'El nombre debe tener al menos 3 caracteres',
        confirmButtonText: 'Aceptar',
      });
      return false;
    }

    if (!formData.email.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Campo Requerido',
        text: 'Por favor ingrese el email',
        confirmButtonText: 'Aceptar',
      });
      return false;
    }

    if (!validateEmail(formData.email)) {
      Swal.fire({
        icon: 'warning',
        title: 'Email Inválido',
        text: 'Por favor ingrese un email válido',
        confirmButtonText: 'Aceptar',
      });
      return false;
    }

    if (formData.phone && !validatePhone(String(formData.phone))) {
      Swal.fire({
        icon: 'warning',
        title: 'Teléfono Inválido',
        text: 'Por favor ingrese un teléfono válido (7-15 dígitos)',
        confirmButtonText: 'Aceptar',
      });
      return false;
    }

    if (mode === 'create' && !formData.password) {
      Swal.fire({
        icon: 'warning',
        title: 'Campo Requerido',
        text: 'Por favor ingrese la contraseña',
        confirmButtonText: 'Aceptar',
      });
      return false;
    }

    if (mode === 'create' && !validatePassword(formData.password)) {
      Swal.fire({
        icon: 'warning',
        title: 'Contraseña Débil',
        text: 'La contraseña debe tener al menos 8 caracteres, una letra mayúscula y un carácter especial',
        confirmButtonText: 'Aceptar',
      });
      return false;
    }

    if (mode === 'edit' && formData.password && !validatePassword(formData.password)) {
      Swal.fire({
        icon: 'warning',
        title: 'Contraseña Débil',
        text: 'La contraseña debe tener al menos 8 caracteres, una letra mayúscula y un carácter especial',
        confirmButtonText: 'Aceptar',
      });
      return false;
    }

    return true;
  };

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

  if (!validateForm()) {
    return;
  }

  setLoading(true);
  try {
    if (mode === 'create') {
      const createData: CreateEmployeeRequest = {
        name: formData.name,
        email: formData.email,
        phone: Number(formData.phone),
        password: formData.password,
        specialty: formData.specialty,
      };
      await EmployeeService.createEmployee(createData, imageFile || undefined);

      await Swal.fire({
        icon: 'success',
        title: '¡Éxito!',
        text: 'Empleado creado exitosamente',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#198754',
      });

      onSuccess?.('Empleado creado exitosamente');
   
      setFormData({
        name: '',
        email: '',
        phone: 0,
        password: '',
        specialty: '',
      });
      setImageFile(null);
      setImagePreview('');
    } else {
      const updateData: UpdateEmployeeRequest = {
        name: formData.name,
        email: formData.email,
        phone: Number(formData.phone),
        specialty: formData.specialty,
        isActive: true,
      };
      await EmployeeService.updateEmployee(formData.id!, updateData, imageFile || undefined);

      await Swal.fire({
        icon: 'success',
        title: '¡Éxito!',
        text: 'Empleado actualizado exitosamente',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#198754',
      });

      onSuccess?.('Empleado actualizado exitosamente');
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 
      mode === 'create' ? 'Error al crear empleado' : 'Error al actualizar empleado';

    Swal.fire({
      icon: 'error',
      title: 'Error',
      text: message,
      confirmButtonText: 'Aceptar',
      confirmButtonColor: '#dc3545',
    });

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
              <h3 className="card-title mb-0">
                {mode === 'create' ? 'Crear Nuevo Empleado' : 'Editar Empleado'}
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="name" className="form-label">Nombre <span className="text-danger">*</span></label>
                  <input type="text"  className={`form-control ${formData.name && formData.name.length < 3 ? 'is-invalid' : formData.name ? 'is-valid' : ''}`} id="name" name="name" value={formData.name} onChange={handleChange}
                    placeholder="Ej: Tú nombre"/>
                  {formData.name && formData.name.length < 3 && (
                    <div className="invalid-feedback d-block">
                      El nombre no puede estar vacio                 
                         </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="email" className="form-label">Email 
                    <span className="text-danger">*</span></label>
                  <input
                    type="email"
                    className={`form-control ${formData.email && !validateEmail(formData.email) ? 'is-invalid' : formData.email ? 'is-valid' : ''}`}
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Ej: luisrivera@gmail.com"
                  />
                  {formData.email && !validateEmail(formData.email) && (
                    <div className="invalid-feedback d-block">
                      Por favor ingrese un email válido
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="phone" className="form-label">
                    Teléfono
                  </label>
                  <input
                    type="number"
                    className={`form-control ${formData.phone && !validatePhone(String(formData.phone)) ? 'is-invalid' : formData.phone ? 'is-valid' : ''}`}
                    id="phone"
                    name="phone"
                    value={formData.phone || ''}
                    onChange={handleChange}
                    placeholder="Ej: 66573828"
                  />
                  {formData.phone && !validatePhone(String(formData.phone)) && (
                    <div className="invalid-feedback d-block">
                      Por favor ingrese un teléfono válido (8 dígitos) y debe comenzar con 2, 4, 5, 6, 7 u 8.
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="password" className="form-label">
                    Contraseña {mode === 'create' && <span className="text-danger">*</span>}
                    {mode === 'edit' && <small className="text-muted">(Dejar vacío para no cambiar)</small>}
                  </label>
                  <input
                    type="password"
                    className={`form-control ${formData.password && !validatePassword(formData.password) ? 'is-invalid' : formData.password ? 'is-valid' : ''}`}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder={mode === 'create' ? 'Ingrese la contraseña' : 'Dejar vacío para no cambiar'}
                  />
                  {formData.password && !validatePassword(formData.password) && (
                    <div className="invalid-feedback d-block">
                      La contraseña debe tener al menos 8 caracteres, una letra mayúscula y un carácter especial
                    </div>
                  )}
                  {formData.password && validatePassword(formData.password) && (
                    <div className="valid-feedback d-block">
                      Contraseña válida
                    </div>
                  )}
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
                        {mode === 'create' ? 'Creando...' : 'Actualizando...'}
                      </>
                    ) : (
                      mode === 'create' ? 'Crear Empleado' : 'Actualizar Empleado'
                    )}
                  </button>
                  <button type="reset" className="btn btn-secondary">
                    {mode === 'create' ? 'Limpiar' : 'Cancelar'}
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
