'use client';

import { useState, FormEvent, ChangeEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Client,
    CreateClientRequest,
    UpdateClientRequest,
} from '@/models/Client';
import { ClientService } from '@/services/client.service';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface ClientFormProps {
    mode: 'create' | 'edit';
    initialData?: Client;
    onSuccess?: (message: string) => void;
    onError?: (error: string) => void;
    registerMode?: boolean;
}

export default function ClientForm({
    mode = 'create',
    initialData,
    onSuccess,
    onError,
    registerMode = false,
}: ClientFormProps) {
    const router = useRouter();
    const [formData, setFormData] = useState<
        CreateClientRequest & { id?: number; currentPassword?: string; newPassword?: string }
    >({
        name: '',
        email: '',
        phone: '',
        password: '',
        currentPassword: '',
        newPassword: '',
    });

    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState('');
    const [loading, setLoading] = useState(false);

    const resetForm = () => {
        setFormData({
            name: '',
            email: '',
            phone: '',
            password: '',
            currentPassword: '',
            newPassword: '',
        });
        setImageFile(null);
        setImagePreview('');
    };

    useEffect(() => {
        if (mode === 'edit' && initialData) {
            setFormData({
                id: initialData.clientId,
                name: initialData.name,
                email: initialData.email,
                phone: initialData.phone || '',
                password: '',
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
        if (!phone) return true;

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
            AlertService.warning('Campo requerido', 'Ingrese el nombre del cliente');
            return false;
        }

        if (formData.name.trim().length < 3) {
            AlertService.warning(
                'Nombre inválido',
                'Debe tener al menos 3 caracteres'
            );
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

        if (formData.phone && !validatePhone(formData.phone)) {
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

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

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
                const createData: CreateClientRequest = {
                    name: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                    password: formData.password,
                };

                await ClientService.createClient(createData, imageFile || undefined);

                await AlertService.success('¡Éxito!', 'Cliente creado correctamente');
                onSuccess?.('Cliente creado exitosamente');

                setFormData({
                    name: '',
                    email: '',
                    phone: '',
                    password: '',
                    currentPassword: '',
                    newPassword: '',
                });
                setImageFile(null);
                setImagePreview('');
            } else {
               
                const updateData: any = {
                    name: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                    isActive: true,
                };

                if (formData.newPassword && formData.newPassword.trim()) {
                    updateData.newPassword = formData.newPassword;
                    updateData.currentPassword = formData.currentPassword;
                }

                await ClientService.updateClient(
                    formData.id!,
                    updateData,
                    imageFile || undefined
                );

                await AlertService.success(
                    '¡Éxito!',
                    'Cliente actualizado correctamente'
                );
                onSuccess?.('Cliente actualizado exitosamente');
            }
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : mode === 'create'
                        ? 'Error al crear cliente'
                        : 'Error al actualizar cliente';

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
                    {registerMode && (
                        <button
                            type="button"
                            className="btn btn-secondary mb-4"
                            onClick={() => router.push('/login')}
                        >
                            <i className="bi bi-arrow-left me-2"></i>
                            Volver al inicio
                        </button>
                    )}
                    <div className="card shadow-lg">
                        <div
                            className={`card-header ${mode === 'edit'
                                    ? 'bg-warning text-dark'
                                    : 'card-header-pink'
                                }`}
                        >
                            <h3 className="mb-0">
                                {registerMode ? 'Crear tu cuenta' : mode === 'edit' ? 'Editar Cliente' : 'Registrar Cliente'}
                            </h3>
                        </div>


                        <div className="card-body">
                            <form onSubmit={handleSubmit} noValidate>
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

                                <div className="mb-3">
                                    <label className="form-label">Teléfono</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        name="phone"
                                        value={formData.phone || ''}
                                        onChange={handleChange}
                                    />
                                </div>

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

                                <div className="d-flex gap-2">
                                    {registerMode && (
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary flex-fill"
                                            onClick={resetForm}
                                            disabled={loading}
                                        >
                                            <i className="bi bi-arrow-clockwise me-2"></i>
                                            Limpiar campos
                                        </button>
                                    )}
                                    <button
                                        type="submit"
                                        className={`btn btn-primary ${registerMode ? 'flex-fill' : 'w-100'}`}
                                        disabled={loading}
                                    >
                                        {loading
                                            ? 'Procesando...'
                                            : registerMode
                                            ? 'Crear mi cuenta'
                                            : mode === 'create'
                                                ? 'Registrar Cliente'
                                                : 'Actualizar Cliente'}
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
 