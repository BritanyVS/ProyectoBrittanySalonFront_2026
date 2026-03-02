"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { ClientService } from "@/services/client.service";
import { PaymentService } from "@/services/payment.service";
import { AppointmentService } from "@/services/appointment.service";
import { Client } from "@/models/Client";
import { Payment } from "@/models/Payment";
import { Appointment } from "@/models/Appointment";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { AlertService } from "@/components/common/AlertService";
import "bootstrap/dist/css/bootstrap.min.css";

export default function ClientPaymentsPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const clientId = Number(params.clientId);

  const [client, setClient] = useState<Client | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [appointmentMap, setAppointmentMap] = useState<Map<number, Appointment>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("todos");

  useEffect(() => {
    loadData();
  }, [clientId, searchParams.toString()]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [clientData, paymentsData] = await Promise.all([
        ClientService.getClientById(clientId),
        PaymentService.getPaymentsByClientId(clientId)
      ]);

      setClient(clientData);

      if (paymentsData.length > 0) {
        const appointmentIds = [...new Set(paymentsData.map(p => p.appointmentId).filter((id): id is number => id !== null && id !== undefined && id > 0))];
        const appointments = await Promise.all(
          appointmentIds.map(id => AppointmentService.getAppointmentById(id).catch(() => null))
        );

        const appointmentMapData = new Map<number, Appointment>();
        appointments.forEach(apt => {
          if (apt) {
            appointmentMapData.set(apt.appointmentId!, apt);
          }
        });

        setAppointmentMap(appointmentMapData);
      }

      setPayments(paymentsData);
    } catch (error) {
      AlertService.error("Error", "No se pudo cargar la información del cliente");
      console.error(error);
      setTimeout(() => router.push("/clients"), 2000);
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    router.push("/clients");
  };

  const handleDeletePayment = async (paymentId: number) => {
    const paymentToDelete = payments.find(p => p.paymentId === paymentId);
    
    // Validar que la cita no esté en estado finalizado
    if (paymentToDelete?.appointmentId) {
      const appointment = appointmentMap.get(paymentToDelete.appointmentId);
      if (appointment && ['Finalizada', 'Completada', 'Completed', 'Finished'].includes(appointment.appointmentStatus || '')) {
        await AlertService.error(
          'No se puede eliminar',
          'No puedes eliminar un pago de una cita que ya ha sido finalizada'
        );
        return;
      }
    }

    const confirmed = await AlertService.confirm(
      "Eliminar pago",
      "¿Estás seguro de que deseas eliminar este pago?",
      "Sí, eliminar",
      "Cancelar"
    );

    if (confirmed) {
      try {
        
        await PaymentService.deletePayment(paymentId);

        if (paymentToDelete?.appointmentId) {
          const newPendingBalance = await AppointmentService.getPendingBalance(paymentToDelete.appointmentId);
          
          if (newPendingBalance && newPendingBalance > 0) {
            const appointment = appointmentMap.get(paymentToDelete.appointmentId);
            if (appointment?.appointmentStatus === "Finalizado") {
              await AppointmentService.updateAppointmentStatus(paymentToDelete.appointmentId, "Pendiente");
            }
          }
        }

        AlertService.success("¡Éxito!", "Pago eliminado correctamente");
        loadData();
      } catch (error) {
        AlertService.error("Error", "No se pudo eliminar el pago");
        console.error(error);
      }
    }
  };

  const filteredPayments = payments.filter(payment => {
    const matchesSearch = !searchTerm || 
      payment.paymentStatus?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.paymentMethod?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.amount.toString().includes(searchTerm);

    const matchesStatus = filterStatus === "todos" || 
      payment.paymentStatus === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalPagado = payments.filter(p => p.paymentStatus === "Pagado").reduce((sum, p) => sum + p.amount, 0);
  const totalAbonos = payments.filter(p => p.paymentStatus === "Abono").reduce((sum, p) => sum + p.amount, 0);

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

  if (!client) {
    return (
      <>
        <Navbar />
        <div className="container mt-5">
          <div className="alert alert-danger">
            No se pudo cargar la información del cliente
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="py-5" style={{ backgroundColor: "#f8f9fa", minHeight: "calc(100vh - 120px)" }}>
        <div className="container">
          <a href="#" onClick={handleBackClick} className="btn btn-secondary mb-4">
            <i className="bi bi-arrow-left me-2"></i>
            Volver a Clientes
          </a>

          <div className="row g-4 mb-5">
            <div className="col-lg-4">
              <div className="card shadow-lg" style={{ borderRadius: "15px", border: "none" }}>
                <div
                  className="card-header"
                  style={{
                    backgroundColor: "#6b4423",
                    color: "white",
                    borderRadius: "15px 15px 0 0",
                    padding: "20px",
                  }}
                >
                  <h5 className="mb-0 fw-bold">
                    <i className="bi bi-person-check me-2"></i>
                    {client.name}
                  </h5>
                </div>
                <div className="card-body p-4">
                  <p className="text-muted small mb-2">
                    <i className="bi bi-envelope me-2"></i>
                    {client.email}
                  </p>
                  {client.phone && (
                    <p className="text-muted small mb-4">
                      <i className="bi bi-telephone me-2"></i>
                      {client.phone}
                    </p>
                  )}
                  <hr/>               
                </div>
              </div>
            </div>
            <div className="col-lg-8">
              <div className="row g-3">
                <div className="col-md-6">
                  <div className="card shadow-lg" style={{ borderRadius: "15px", border: "none" }}>
                    <div
                      className="card-header"
                      style={{
                        backgroundColor: "#28a745",
                        color: "white",
                        borderRadius: "15px 15px 0 0",
                        padding: "15px",
                      }}
                    >
                      <h6 className="mb-0 fw-bold">
                        <i className="bi bi-check-circle me-2"></i>
                        Pagos Completos
                      </h6>
                    </div>
                    <div className="card-body p-4 text-center">
                      <p className="fw-bold" style={{ color: "#28a745", fontSize: "1.8rem" }}>
                        ₡{totalPagado.toLocaleString("es-CR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <small className="text-muted">
                        {payments.filter(p => p.paymentStatus === "Pagado").length} transacción(es)
                      </small>
                    </div>
                  </div>
                </div>

                <div className="col-md-6">
                  <div className="card shadow-lg" style={{ borderRadius: "15px", border: "none" }}>
                    <div
                      className="card-header"
                      style={{
                        backgroundColor: "#ffc107",
                        color: "white",
                        borderRadius: "15px 15px 0 0",
                        padding: "15px",
                      }}
                    >
                      <h6 className="mb-0 fw-bold">
                        <i className="bi bi-wallet2 me-2"></i>
                        Abonos Registrados
                      </h6>
                    </div>
                    <div className="card-body p-4 text-center">
                      <p className="fw-bold" style={{ color: "#ffc107", fontSize: "1.8rem" }}>
                        ₡{totalAbonos.toLocaleString("es-CR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <small className="text-muted">
                        {payments.filter(p => p.paymentStatus === "Abono").length} transacción(es)
                      </small>
                    </div>
                  </div>
                </div>

                <div className="col-12">
                  <div className="card shadow-lg" style={{ borderRadius: "15px", border: "none" }}>
                    <div
                      className="card-header"
                      style={{
                        backgroundColor: "#17a2b8",
                        color: "white",
                        borderRadius: "15px 15px 0 0",
                        padding: "15px",
                      }}
                    >
                      <h6 className="mb-0 fw-bold">
                        <i className="bi bi-cash-coin me-2"></i>
                        Total de Pagos
                      </h6>
                    </div>
                    <div className="card-body p-4 text-center">
                      <p className="fw-bold" style={{ color: "#17a2b8", fontSize: "1.8rem" }}>
                        ₡{totalAmount.toLocaleString("es-CR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <small className="text-muted">
                        {payments.length} transacción(es) en total
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card shadow-lg" style={{ borderRadius: "15px", border: "none" }}>
            <div
              className="card-header"
              style={{
                backgroundColor: "#6b4423",
                color: "white",
                borderRadius: "15px 15px 0 0",
                padding: "20px",
              }}
            >
              <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0 fw-bold">
                  <i className="bi bi-receipt me-2"></i>
                  Historial de Pagos
                </h5>
                <button
                  className="btn btn-light btn-sm"
                  onClick={() => router.push(`/clients/payment/${clientId}`)}
                >
                  <i className="bi bi-plus-circle me-2"></i>
                  Nuevo Pago
                </button>
              </div>
            </div>

            <div className="card-body p-4">
              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-bold">
                    <i className="bi bi-search me-2"></i>
                    Buscar
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Buscar por estado, método o monto..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-bold">
                    <i className="bi bi-funnel me-2"></i>
                    Filtrar por Estado
                  </label>
                  <select
                    className="form-select"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="todos">Todos</option>
                    <option value="Pagado">Pagado</option>
                    <option value="Abono">Abono</option>
                  </select>
                </div>
              </div>
              {filteredPayments.length === 0 ? (
                <div className="alert alert-info" role="alert">
                  <i className="bi bi-info-circle me-2"></i>
                  No hay pagos registrados con los filtros aplicados
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover table-sm">
                    <thead className="table-light">
                      <tr>
                        <th style={{ fontSize: "0.9rem" }}>Fecha</th>
                        <th style={{ fontSize: "0.9rem" }}>Estado</th>
                        <th style={{ fontSize: "0.9rem" }}>Monto</th>
                        <th style={{ fontSize: "0.9rem" }}>Método</th>
                        <th style={{ fontSize: "0.9rem" }}>Cita</th>
                        <th style={{ fontSize: "0.9rem" }}>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayments.map((payment) => {
                        const appointment = payment.appointmentId ? appointmentMap.get(payment.appointmentId) : undefined;
                        const paymentDate = new Date(payment.paymentDate);
                        const badgeColor = payment.paymentStatus === "Pagado" ? "success" : "warning";

                        return (
                          <tr key={payment.paymentId}>
                            <td style={{ fontSize: "0.9rem" }}>
                              {paymentDate.toLocaleDateString("es-CR")}
                            </td>
                            <td style={{ fontSize: "0.9rem" }}>
                              <span className={`badge bg-${badgeColor}`}>
                                {payment.paymentStatus || "Pendiente"}
                              </span>
                            </td>
                            <td style={{ fontSize: "0.9rem", fontWeight: "bold" }}>
                              ₡{payment.amount.toLocaleString("es-CR", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </td>
                            <td style={{ fontSize: "0.9rem" }}>
                              {payment.paymentMethod === "Efectivo" && (
                                <i className="bi bi-cash-coin me-2" style={{ color: "#28a745" }}></i>
                              )}
                              {payment.paymentMethod === "Sinpe" && (
                                <i className="bi bi-credit-card me-2" style={{ color: "#0066cc" }}></i>
                              )}
                              {payment.paymentMethod || "N/A"}
                            </td>
                            <td style={{ fontSize: "0.9rem" }}>
                              {appointment ? (
                                <small className="text-muted">
                                  {new Date(appointment.appointmentDate).toLocaleDateString("es-CR")}
                                </small>
                              ) : (
                                <span className="text-muted">-</span>
                              )}
                            </td>
                            <td style={{ fontSize: "0.9rem" }}>
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => handleDeletePayment(payment.paymentId)}
                                title="Eliminar pago"
                              >
                                <i className="bi bi-trash"></i>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
