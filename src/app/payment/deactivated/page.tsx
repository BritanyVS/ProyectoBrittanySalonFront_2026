'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PaymentService } from '@/services/payment.service';
import { Payment } from '@/models/Payment';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function DeactivatedPaymentsPage() {
  const router = useRouter();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadPayments();
    require('bootstrap/dist/js/bootstrap.bundle.min.js');
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadPayments();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const data = await PaymentService.getPaymentsByStatus(false);
      console.log('Pagos desactivados:', data);
      setPayments(data);
    } catch (err) {
      setError('Error al cargar los pagos desactivados');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (payment: Payment) => {
    setSelectedPayment(payment);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedPayment(null);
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
          <h1>Pagos Desactivados</h1>
          <a href="/payment" className="btn btn-secondary">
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
                  <th>Monto</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                  <th>Método</th>
                  <th>ID Cita</th>
                  <th style={{ width: '100px' }}>Estado Pago</th>
                  <th style={{ width: '80px' }} className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-5">
                      <div className="text-muted">
                        <i className="bi bi-check-circle" style={{ fontSize: '3rem' }}></i>
                        <p className="mt-2">No hay pagos desactivados</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  payments.map((payment, index) => (
                    <tr key={payment.paymentId}>
                      <td className="fw-bold text-muted">{index + 1}</td>
                      <td>
                        <strong>₡{payment.amount}</strong>
                      </td>
                      <td>
                        <span className="badge bg-danger">
                          <i className="bi bi-x-circle me-1"></i>
                          Inactivo
                        </span>
                      </td>
                      <td>{payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : '-'}</td>
                      <td>{payment.paymentMethod || '-'}</td>
                      <td>{payment.appointmentId}</td>
                      <td>
                        <span className={`badge ${payment.paymentStatus === "Pagado" ? "bg-success" : "bg-warning"}`}>
                          {payment.paymentStatus || "-"}
                        </span>
                      </td>
                      <td className="text-center">
                        <button
                          className="btn btn-sm btn-outline-info"
                          onClick={() => handleViewDetails(payment)}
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

      {showModal && selectedPayment && (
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
                <h5 className="modal-title">Detalles del Pago</h5>
                <button className="btn-close btn-close-white" onClick={closeModal} />
              </div>
              <div className="modal-body">
                <h4>Monto: ₡{selectedPayment.amount}</h4>
                <p><strong>Estado del Pago:</strong> {selectedPayment.paymentStatus || '-'}</p>
                <p><strong>Fecha:</strong> {selectedPayment.paymentDate ? new Date(selectedPayment.paymentDate).toLocaleDateString() : '-'}</p>
                <p><strong>Método:</strong> {selectedPayment.paymentMethod || '-'}</p>
                <p><strong>ID Cita:</strong> {selectedPayment.appointmentId}</p>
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
    </>
  );
}
