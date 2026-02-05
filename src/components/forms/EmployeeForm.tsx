'use client';

import { useState, FormEvent, ChangeEvent, useEffect } from 'react';
import {
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  Employee
} from '@/models/Employee';
import { EmployeeService } from '@/services/employee.service';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface EmployeeFormProps {
  mode: 'create' | 'edit';
  initialData?: Employee;
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
}

export default function EmployeeForm({
  mode = 'create',
  initialData,
  onSuccess,
  onError,
}: EmployeeFormProps) {
  const [formData, setFormData] = useState<CreateEmployeeRequest & { id?: number; currentPassword?: string; newPassword?: string }>({
    name: '',
    email: '',
    phone: 0,
    password: '',
    specialty: '',
    currentPassword: '',
    newPassword: '',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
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
        currentPassword: '',
        newPassword: '',
      });

      if (initialData.imageUrl) {
        setImagePreview(initialData.imageUrl);
      }
    }
  }, [mode, initialData]);

  const validateEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validatePhone = (phone: string) => {
    const phoneRegex = /^\d{8}$/;
    const validStartDigits = ['2', '4', '5', '6', '7', '8'];
    return phoneRegex.test(phone) && validStartDigits.includes(phone.charAt(0));
  };

  const validatePassword = (password: string) => {
    return (
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[!@#$%^&*(),.?":{}|<>]/.test(password)
    );
  };

  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      AlertService.warning('Campo requerido', 'Ingrese el nombre del empleado');
      return false;
    }

    if (formData.name.trim().length < 3) {
      AlertService.warning('Nombre inválido', 'Debe tener al menos 3 caracteres');
      return false;
    }

    if (!formData.email.trim()) {
      AlertService.warning('Campo requerido', 'Ingrese el email');
      return false;
    }

    if (!validateEmail(formData.email)) {
      AlertService.warning('Email inválido', 'Ingrese un email válido');
      return false;
    }

    if (formData.phone && !validatePhone(String(formData.phone))) {
      AlertService.warning(
        'Teléfono inválido',
        'Debe tener 8 dígitos y comenzar con 2, 4, 5, 6, 7 u 8'
      );
      return false;
    }

    if (mode === 'create' && !formData.password) {
      AlertService.warning('Campo requerido', 'Ingrese la contraseña');
      return false;
    }

    if (
      (mode === 'create' && !validatePassword(formData.password)) ||
      (mode === 'edit' && formData.newPassword && !validatePassword(formData.newPassword))
    ) {
      AlertService.warning(
        'Contraseña débil',
        'Debe tener 8 caracteres, una mayúscula y un carácter especial'
      );
      return false;
    }

    if (mode === 'edit' && formData.newPassword && !formData.currentPassword) {
      AlertService.warning('Campo requerido', 'Ingrese su contraseña actual para cambiar la contraseña');
      return false;
    }

    return true;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo de archivo
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ];
    if (!allowedTypes.includes(file.type)) {
      AlertService.warning('Formato no permitido', 'Solo se permiten imágenes JPEG, PNG, GIF o WebP.');
      e.target.value = '';
      setImageFile(null);
      setImagePreview('');
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateForm()) return;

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

        await AlertService.success('¡Éxito!', 'Empleado creado correctamente');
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

        if (formData.newPassword) {
          updateData.newPassword = formData.newPassword;
          updateData.currentPassword = formData.currentPassword;
        }

        await EmployeeService.updateEmployee(
          formData.id!,
          updateData,
          imageFile || undefined
        );

        await AlertService.success('¡Éxito!', 'Empleado actualizado correctamente');
        onSuccess?.('Empleado actualizado exitosamente');
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : mode === 'create'
            ? 'Error al crear empleado'
            : 'Error al actualizar empleado';

      AlertService.error('Error', message);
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
            <div
              className={`card-header ${mode === 'edit'
                  ? 'bg-warning text-dark'
                  : 'card-header-pink'
                }`}
            >
              <h3 className="mb-0">
                {mode === 'edit' ? 'Editar Empleado' : 'Crear Empleado'}
              </h3>
            </div>


            <div className="card-body">
              <form onSubmit={handleSubmit} noValidate>
                {/* Nombre */}
                <div className="mb-3">
                  <label className="form-label">Nombre *</label>
                  <input
                    type="text"
                    className="form-control"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>

                {/* Email */}
                <div className="mb-3">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>

                {/* Teléfono */}
                <div className="mb-3">
                  <label className="form-label">Teléfono</label>
                  <input
                    type="number"
                    className="form-control"
                    name="phone"
                    value={formData.phone || ''}
                    onChange={handleChange}
                  />
                </div>

                {/* Contraseña */}
                <div className="mb-3">
                  <label className="form-label">
                    {mode === 'edit'
                      ? 'Nueva contraseña (opcional)'
                      : 'Contraseña *'}
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    name={mode === 'edit' ? 'newPassword' : 'password'}
                    value={mode === 'edit' ? (formData.newPassword || '') : formData.password}
                    onChange={handleChange}
                    placeholder={mode === 'edit' ? 'Dejar en blanco para no cambiar' : ''}
                  />
                </div>

                {/* Contraseña Actual (solo en edición) */}
                {mode === 'edit' && formData.newPassword && (
                  <div className="mb-3">
                    <label className="form-label">Contraseña Actual *</label>
                    <input
                      type="password"
                      className="form-control"
                      name="currentPassword"
                      value={formData.currentPassword || ''}
                      onChange={handleChange}
                      placeholder="Ingrese su contraseña actual para cambiar la contraseña"
                    />
                  </div>
                )}

                {/* Especialidad */}
                <div className="mb-3">
                  <label className="form-label">Especialidad</label>
                  <select
                    className="form-select"
                    name="specialty"
                    value={formData.specialty}
                    onChange={handleChange}
                  > 
                    <option value="">Seleccionar</option>
                    <option value="Peluquería">Peluquería</option>
                    <option value="Manicura">Manicura</option>
                    <option value="Pedicura">Pedicura</option>
                    <option value="Masajes">Masajes</option>
                    <option value="Faciales">Faciales</option>
                  </select>
                </div>

                {/* Imagen */}
                <div className="mb-3">
                  <label className="form-label">Foto</label>
                  <input
                    type="file"
                    className="form-control"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={handleImageChange}
                  />
                  {imagePreview && (
                    <img
                      src={imagePreview}
                      className="img-thumbnail mt-3"
                      style={{ maxWidth: 200 }}
                    />
                  )}
                </div>

                {/* Botón */}
                <button className="btn btn-primary w-100" disabled={loading}>
                  {loading
                    ? 'Procesando...'
                    : mode === 'create'
                      ? 'Crear Empleado'
                      : 'Actualizar Empleado'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
