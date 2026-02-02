'use client';

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useRouter } from 'next/navigation';
import { AlertService } from '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  specialty?: string;
  pendingBalance?: number | null;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedEmail, setEditedEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUserProfile();
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  const loadUserProfile = () => {
    try {
      console.log('=== CARGANDO PERFIL ===');
      
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');

      console.log('Token existe:', !!token);
      console.log('Token valor:', token);
      console.log('User existe:', !!userStr);
      console.log('User string:', userStr);

      if (!userStr || userStr === 'null' || userStr === 'undefined') {
        console.log('Error no exixte el usuario ');
        router.push('/login');
        return;
      }

      const userData = JSON.parse(userStr);
      console.log('User data parsed:', userData);
      
      if (!userData.id || !userData.name || !userData.email) {
        console.log('Datos de usuario incompletos');
        router.push('/login');
        return;
      }
      
      console.log('Perfil cargado exitosamente');
      setUser(userData);
      setEditedName(userData.name);
      setEditedEmail(userData.email);
    } catch (error) {
      console.error('Error al cargar perfil:', error);
      router.push('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (user) {
      setEditedName(user.name);
      setEditedEmail(user.email);
    }
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!editedName.trim() || !editedEmail.trim()) {
      AlertService.error('El nombre y correo son obligatorios');
      return;
    }

    setSaving(true);
    try {
      const updatedUser = {
        ...user,
        name: editedName,
        email: editedEmail
      };
      
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser as UserProfile);
      setIsEditing(false);
      AlertService.success('Perfil actualizado exitosamente');
    } catch (error) {
      AlertService.error('Error al actualizar el perfil');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    router.push('/login');
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
          <div className="spinner-border" style={{ color: '#6b4423' }} role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      </>
    );
  }

  if (!user) {
    return null;
  }

  const getRoleName = (role: string) => {
    return role === 'EMPLOYEE' ? 'Empleado' : 'Cliente';
  };

  return (
    <>
      <Navbar />
      <div style={{ 
        backgroundColor: '#f5ebe0', 
        minHeight: '100vh',
        paddingTop: '80px',
        paddingBottom: '40px'
      }}>
        <div className="container py-5">
          {/* Botón Volver */}
          <div className="mb-3">
            <button
              onClick={() => router.back()}
              className="btn"
              style={{ 
                color: '#6b4423', 
                fontWeight: '600', 
                fontSize: '1rem',
                border: '2px solid #6b4423',
                borderRadius: '8px',
                padding: '8px 16px'
              }}
            >
              <i className="bi bi-arrow-left-short me-1" style={{ fontSize: '1.5rem', verticalAlign: 'middle' }}></i>
              Volver
            </button>
          </div>

          <div className="row justify-content-center">
            <div className="col-lg-8">

              <div className="card shadow-lg" style={{ 
                borderRadius: '20px', 
                border: 'none',
                overflow: 'hidden'
              }}>

                <div style={{ 
                  background: 'linear-gradient(135deg, #6b4423 0%, #8b5a3c 100%)',
                  padding: '40px 30px',
                  textAlign: 'center',
                  color: 'white',
                  position: 'relative'
                }}>

                  <div style={{
                    width: '150px',
                    height: '150px',
                    borderRadius: '50%',
                    backgroundColor: 'white',
                    margin: '0 auto 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
                    border: '5px solid rgba(255,255,255,0.3)'
                  }}>
                    <svg 
                      xmlns="http://www.w3.org/2000/svg" 
                      width="80" 
                      height="80" 
                      fill="#6b4423" 
                      viewBox="0 0 16 16"
                    >
                      <path d="M11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"/>
                      <path fillRule="evenodd" d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm8-7a7 7 0 0 0-5.468 11.37C3.242 11.226 4.805 10 8 10s4.757 1.225 5.468 2.37A7 7 0 0 0 8 1z"/>
                    </svg>
                  </div>
                  <h2 className="mb-2 fw-bold">{user.name}</h2>
                  <p className="mb-0" style={{ 
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    padding: '8px 20px',
                    borderRadius: '25px',
                    display: 'inline-block',
                    fontSize: '0.95rem',
                    fontWeight: '600'
                  }}>
                    {getRoleName(user.role)}
                  </p>
                </div>

                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <h5 className="mb-0 fw-bold" style={{ color: '#2c1810' }}>
                      <i className="bi bi-person-lines-fill me-2"></i>
                      Información Personal
                    </h5>
                    {isEditing && (
                      <span className="badge" style={{ 
                        backgroundColor: '#6b4423',
                        fontSize: '0.85rem',
                        padding: '8px 15px'
                      }}>
                        Modo Edición
                      </span>
                    )}
                  </div>

                  <div className="mb-4 p-3" style={{ 
                    backgroundColor: '#f8f9fa',
                    borderRadius: '12px',
                    border: isEditing ? '2px solid #6b4423' : '2px solid #e8d5c4',
                    transition: 'all 0.3s'
                  }}>
                    <label className="form-label mb-2 fw-bold" style={{ color: '#6b4423', fontSize: '0.85rem' }}>
                      <i className="bi bi-person-fill me-2"></i>
                      Nombre Completo
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        className="form-control"
                        value={editedName}
                        onChange={(e) => setEditedName(e.target.value)}
                        style={{
                          border: 'none',
                          backgroundColor: 'white',
                          fontSize: '1.1rem',
                          fontWeight: '500',
                          color: '#2c1810',
                          padding: '10px'
                        }}
                      />
                    ) : (
                      <p className="mb-0" style={{ 
                        fontSize: '1.1rem',
                        color: '#2c1810',
                        fontWeight: '500'
                      }}>
                        {user.name}
                      </p>
                    )}
                  </div>

                  <div className="mb-4 p-3" style={{ 
                    backgroundColor: '#f8f9fa',
                    borderRadius: '12px',
                    border: isEditing ? '2px solid #6b4423' : '2px solid #e8d5c4',
                    transition: 'all 0.3s'
                  }}>
                    <label className="form-label mb-2 fw-bold" style={{ color: '#6b4423', fontSize: '0.85rem' }}>
                      <i className="bi bi-envelope-fill me-2"></i>
                      Correo Electrónico
                    </label>
                    {isEditing ? (
                      <input
                        type="email"
                        className="form-control"
                        value={editedEmail}
                        onChange={(e) => setEditedEmail(e.target.value)}
                        style={{
                          border: 'none',
                          backgroundColor: 'white',
                          fontSize: '1.1rem',
                          fontWeight: '500',
                          color: '#2c1810',
                          padding: '10px'
                        }}
                      />
                    ) : (
                      <p className="mb-0" style={{ 
                        fontSize: '1.1rem',
                        color: '#2c1810',
                        fontWeight: '500'
                      }}>
                        {user.email}
                      </p>
                    )}
                  </div>

                  <div className="mb-4 p-3" style={{ 
                    backgroundColor: '#f8f9fa',
                    borderRadius: '12px',
                    border: '2px solid #e8d5c4'
                  }}>
                    <label className="form-label mb-2 fw-bold" style={{ color: '#6b4423', fontSize: '0.85rem' }}>
                      <i className="bi bi-telephone-fill me-2"></i>
                      Teléfono
                    </label>
                    <p className="mb-0" style={{ 
                      fontSize: '1.1rem',
                      color: '#2c1810',
                      fontWeight: '500'
                    }}>
                      {user.phone}
                    </p>
                  </div>

                  {user.role === 'EMPLOYEE' && user.specialty && (
                    <div className="mb-4 p-3" style={{ 
                      backgroundColor: '#f8f9fa',
                      borderRadius: '12px',
                      border: '2px solid #e8d5c4'
                    }}>
                      <label className="form-label mb-2 fw-bold" style={{ color: '#6b4423', fontSize: '0.85rem' }}>
                        <i className="bi bi-award-fill me-2"></i>
                        Especialidad
                      </label>
                      <p className="mb-0" style={{ 
                        fontSize: '1.1rem',
                        color: '#2c1810',
                        fontWeight: '500'
                      }}>
                        {user.specialty}
                      </p>
                    </div>
                  )}

                  {user.role === 'CLIENT' && user.pendingBalance !== null && user.pendingBalance !== undefined && (
                    <div className="mb-4 p-3" style={{ 
                      backgroundColor: '#f8f9fa',
                      borderRadius: '12px',
                      border: '2px solid #e8d5c4'
                    }}>
                      <label className="form-label mb-2 fw-bold" style={{ color: '#6b4423', fontSize: '0.85rem' }}>
                        <i className="bi bi-cash-coin me-2"></i>
                        Saldo Pendiente
                      </label>
                      <p className="mb-0" style={{ 
                        fontSize: '1.3rem',
                        color: user.pendingBalance > 0 ? '#dc3545' : '#28a745',
                        fontWeight: 'bold'
                      }}>
                        ${user.pendingBalance.toFixed(2)}
                      </p>
                    </div>
                  )}


                  <div className="mb-4 p-3" style={{ 
                    backgroundColor: '#f8f9fa',
                    borderRadius: '12px',
                    border: '2px solid #e8d5c4'
                  }}>
                    <label className="form-label mb-2 fw-bold" style={{ color: '#6b4423', fontSize: '0.85rem' }}>
                      <i className="bi bi-shield-check me-2"></i>
                      Tipo de Cuenta
                    </label>
                    <p className="mb-0" style={{ 
                      fontSize: '1.1rem',
                      color: '#2c1810',
                      fontWeight: '500'
                    }}>
                      {getRoleName(user.role)}
                    </p>
                  </div>

                  <div className="mt-5">
                    {isEditing ? (
                      <div className="d-flex gap-3 mb-3">
                        <button
                          className="btn flex-fill"
                          onClick={handleSave}
                          disabled={saving}
                          style={{
                            backgroundColor: '#28a745',
                            color: 'white',
                            borderRadius: '12px',
                            padding: '12px',
                            fontWeight: '600',
                            border: 'none'
                          }}
                        >
                          <i className="bi bi-check-circle me-2"></i>
                          {saving ? 'Guardando...' : 'Guardar Cambios'}
                        </button>
                        <button
                          className="btn flex-fill"
                          onClick={handleCancelEdit}
                          disabled={saving}
                          style={{
                            backgroundColor: '#6c757d',
                            color: 'white',
                            borderRadius: '12px',
                            padding: '12px',
                            fontWeight: '600',
                            border: 'none'
                          }}
                        >
                          <i className="bi bi-x-circle me-2"></i>
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="d-flex gap-3">
                        <button
                          className="btn flex-fill"
                          onClick={handleEdit}
                          style={{
                            backgroundColor: '#6b4423',
                            color: 'white',
                            borderRadius: '12px',
                            padding: '12px',
                            fontWeight: '600',
                            border: 'none'
                          }}
                        >
                          <i className="bi bi-pencil-fill me-2"></i>
                          Editar mi Perfil
                        </button>
                        <button
                          className="btn flex-fill"
                          onClick={handleLogout}
                          style={{
                            backgroundColor: '#dc3545',
                            color: 'white',
                            borderRadius: '12px',
                            padding: '12px',
                            fontWeight: '600',
                            border: 'none'
                          }}
                        >
                          <i className="bi bi-box-arrow-right me-2"></i>
                          Cerrar Sesión
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
