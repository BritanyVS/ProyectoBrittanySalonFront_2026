'use client';

import { useEffect, useState } from 'react';
import { ClientService } from '@/services/client.service';
import { Client } from '@/models/Client';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import 'bootstrap/dist/css/bootstrap.min.css';
import { AlertService } from '@/components/common/AlertService';
import { useRouter } from "next/navigation";
import { AppointmentService } from '@/services/appointment.service';
import { Appointment } from '@/models/Appointment';
 
export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [calculatedPendingBalance, setCalculatedPendingBalance] = useState(0);
  const router = useRouter();

  useEffect(() => {
    loadClients();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadClients();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      const data = await ClientService.getAllClients();
      setClients(data);
    } catch (err) {
      setError('Error al cargar los clientes');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

 const handleDelete = async (client: Client) => {
     const confirmed = await AlertService.confirm(
       'Desactivar cliente?',
       `¿Estás seguro de desactivar "${client.name}"? Esta acción no se puede deshacer.`,
       'Sí, desactivar',
       'Cancelar'
     );
 
     if (confirmed) {
       try {
         await ClientService.deactivateClient(client.clientId!);
         await AlertService.success('¡Desactivado!', 'El cliente ha sido desactivado correctamente');
         loadClients();
       } catch (err) {
         await AlertService.error('Error', 'No se pudo desactivar el cliente');
         console.error(err);
       }
     }
   };

  const calculateTotalPendingBalance = (appointments: Appointment[]) => {
    return appointments.reduce((total, appointment) => {
      return total + (appointment.pendingBalance || 0);
    }, 0);
  };

  const handleViewClient = async (client: Client) => {
    try {
      const refreshedClient = await ClientService.getClientById(client.clientId!);
      const appointments = await AppointmentService.getAllAppointments(client.clientId!);
      
      // Obtener el pendingBalance para cada cita
      const appointmentsWithBalance = await Promise.all(
        appointments.map(async (apt) => ({
          ...apt,
          pendingBalance: await AppointmentService.getPendingBalance(apt.appointmentId!)
        }))
      );
      
      const calculated = calculateTotalPendingBalance(appointmentsWithBalance);
      setCalculatedPendingBalance(calculated);
      setSelectedClient(refreshedClient);
      setShowModal(true);
    } catch (error) {
      setSelectedClient(client);
      setShowModal(true);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedClient(null);
  };

  const handleUpdatePendingBalance = (clientId: number) => {
    router.push(`/clients/payment/${clientId}`);
  };

  const handleViewAppointments = (clientId: number) => {
    router.push(`/appointment/list/by-client/${clientId}`);
  };

  const filteredClients = clients
    .filter(client => client.isActive)
    .filter(client =>
      client.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="container mt-5 text-center">
          <div className="spinner-border" role="status" />
        </div>
        <Footer />
      </>
    );
  }

  return (
    <ProtectedRoute>
      <Navbar />

      <main className="container py-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>Clientes Activos</h1>
          <div className="d-flex gap-2">
            <a href="/clients/deactivated" className="btn btn-secondary">
              <i className="bi bi-archive me-2"></i>
              Desactivados
            </a>
            <a href="/clients/create" className="btn btn-primary">
              <i className="bi bi-plus-circle me-2"></i>
              Nuevo Cliente
            </a>
          </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="card shadow mb-4">
          <div className="card-body">
            <label className="form-label">
              <i className="bi bi-search me-2"></i>
              Buscar cliente
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="Buscar por nombre..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <small className="text-muted mt-2 d-block">
                Mostrando {filteredClients.length} clientes activos
              </small>
            )}
          </div>
        </div>

        <div className="card shadow">
          <div className="card-body table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>Cliente</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Estado</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5 text-muted">
                      No se encontraron clientes activos
                    </td>
                  </tr>
                ) : (
                  filteredClients.map((client, index) => (
                    <tr key={client.clientId}>
                      <td className="fw-bold text-muted">{index + 1}</td>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          {client.imageUrl ? (
                            <img
                              src={client.imageUrl}
                              className="rounded-circle"
                              style={{ width: 45, height: 45, objectFit: 'cover' }}
                            />
                          ) : (
                            <div
                              className="bg-light rounded-circle d-flex align-items-center justify-content-center"
                              style={{ width: 45, height: 45 }}
                            >
                              <i className="bi bi-person text-muted"></i>
                            </div>
                          )}
                          <strong>{client.name}</strong>
                        </div>
                      </td>
                      <td>{client.email}</td>
                      <td>{client.phone || '-'}</td>
                      <td>
                        <span className="badge bg-success">Activo</span>
                      </td>
                      <td>
                        <div className="d-flex justify-content-center gap-2">
                          <button
                            className="btn btn-sm btn-outline-info"
                            onClick={() => handleViewClient(client)}
                            title="Ver detalles"
                          >
                            <i className="bi bi-eye"></i>
                          </button>
                          <a
                            href={`/clients/update/${client.clientId}`}
                            className="btn btn-sm btn-outline-warning"
                            title="Editar cliente"
                          >
                            <i className="bi bi-pencil"></i>
                          </a>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(client)}
                            title="Desactivar cliente"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleViewAppointments(client.clientId!)}
                            title="Ver citas"
                          >
                            <i className="bi bi-calendar-check"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-success"
                            onClick={() => router.push(`/clients/payments/${client.clientId!}`)}
                            title="Ver pagos"
                          >
                            <i className="bi bi-receipt"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {showModal && selectedClient && (
        <div
          className="modal fade show"
          style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={closeModal}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header bg-info text-white">
                <h5 className="modal-title">Detalles del Cliente</h5>
                <button className="btn-close btn-close-white" onClick={closeModal} />
              </div>
              <div className="modal-body">
                <h4>{selectedClient.name}</h4>
                <p><strong>Email:</strong> {selectedClient.email}</p>
                <p><strong>Teléfono:</strong> {selectedClient.phone || '-'}</p>
                <p><strong>Saldo pendiente:</strong> ₡{calculatedPendingBalance.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={closeModal}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </ProtectedRoute>
  );
}
