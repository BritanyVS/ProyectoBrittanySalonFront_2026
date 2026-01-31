'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ClientService } from '@/services/client.service';
import { Client } from '@/models/Client';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function DeactivatedClientsPage() {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadClients();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      const data = await ClientService.getAllClients();
      const inactiveClients = data.filter(client => !client.isActive);
      setClients(inactiveClients);
    } catch (err) {
      setError('Error al cargar los clientes desactivados');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (client: Client) => {
    setSelectedClient(client);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedClient(null);
  };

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
    <>
      <Navbar />

      <main className="container py-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>Clientes Desactivados</h1>
          <a href="/clients" className="btn btn-secondary">
            <i className="bi bi-arrow-left me-2"></i>
            Volver a Activos
          </a>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="card shadow">
          <div className="card-body table-responsive">
            <table className="table table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '50px' }}>#</th>
                  <th>Cliente</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Saldo pendiente</th>
                  <th style={{ width: '100px' }}>Estado</th>
                  <th style={{ width: '80px' }} className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clients.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5">
                      <div className="text-muted">
                        <i className="bi bi-check-circle" style={{ fontSize: '3rem' }}></i>
                        <p className="mt-2">No hay clientes desactivados</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  clients.map((client, index) => (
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
                        <span className="badge bg-secondary">
                          {client.pendingBalance ?? 'Sin saldo'}
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-danger">
                          <i className="bi bi-x-circle me-1"></i>
                          Inactivo
                        </span>
                      </td>
                      <td className="text-center">
                        <button
                          className="btn btn-sm btn-outline-info"
                          onClick={() => handleViewDetails(client)}
                          title="Ver detalles"
                        >
                          <i className="bi bi-eye"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Modal */}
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
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">
                  <i className="bi bi-info-circle me-2"></i>
                  Detalles del Cliente (Desactivado)
                </h5>
                <button className="btn-close btn-close-white" onClick={closeModal} />
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-4 text-center">
                    {selectedClient.imageUrl ? (
                      <img
                        src={selectedClient.imageUrl}
                        className="img-fluid rounded-circle mb-3"
                        style={{ width: 180, height: 180, objectFit: 'cover' }}
                      />
                    ) : (
                      <div
                        className="bg-light rounded-circle d-flex align-items-center justify-content-center mx-auto"
                        style={{ width: 180, height: 180 }}
                      >
                        <i className="bi bi-person text-muted" style={{ fontSize: '4rem' }}></i>
                      </div>
                    )}
                  </div>

                  <div className="col-md-8">
                    <h4>{selectedClient.name}</h4>
                    <p><strong>Email:</strong> {selectedClient.email}</p>
                    <p><strong>Teléfono:</strong> {selectedClient.phone || '-'}</p>
                    <p><strong>Saldo pendiente:</strong> ${selectedClient.pendingBalance ?? 0}</p>
                    <span className="badge bg-danger fs-6">
                      <i className="bi bi-x-circle me-1"></i>
                      Inactivo
                    </span>
                  </div>
                </div>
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

      <style jsx>{`
        .btn-outline-info {
          border-color: #0dcaf0 !important;
          color: #0dcaf0 !important;
          background: white !important;
          transition: all 0.2s ease;
          border-width: 2px !important;
          font-weight: 500;
        }

        .btn-outline-info:hover {
          background: #0dcaf0 !important;
          color: white !important;
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(13, 202, 240, 0.3);
        }

        .table-hover tbody tr:hover {
          background-color: #f8f9fa;
          transform: translateY(-1px);
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }
      `}</style>
    </>
  );
}
