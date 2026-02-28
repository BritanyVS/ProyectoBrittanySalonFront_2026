"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PaymentService } from "@/services/payment.service";
import { AppointmentService } from "@/services/appointment.service";
import { Payment } from "@/models/Payment";
import { Appointment } from "@/models/Appointment";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import { AlertService } from "@/components/common/AlertService";
import "bootstrap/dist/css/bootstrap.min.css";

export default function MyPaymentsPage() {
  const router = useRouter();
  const [clientId, setClientId] = useState<number | null>(null);
  const [clientName, setClientName] = useState<string>("");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [appointmentMap, setAppointmentMap] = useState<Map<number, Appointment>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("todos");

  useEffect(() => {
    loadClientData();
  }, []);

  const loadClientData = async () => {
    try {
      setLoading(true);
      const userStr = localStorage.getItem("user");
      
      if (!userStr) {
        router.push("/login");
        return;
      }

      const user = JSON.parse(userStr);

      if (user.role !== "CLIENT") {
        router.push("/dashboard");
        return;
      }

      setClientId(user.id);
      setClientName(user.name);

      const paymentsData = await PaymentService.getPaymentsByClientId(user.id);
      setPayments(paymentsData);

      if (paymentsData.length > 0) {
        const appointmentIds = [...new Set(paymentsData.map(p => p.appointmentId).filter(Boolean))];
        const appointments = await Promise.all(
          appointmentIds.map(id => AppointmentService.getAppointmentById(id as number).catch(() => null))
        );

        const appointmentMapData = new Map<number, Appointment>();
        appointments.forEach(apt => {
          if (apt) {
            appointmentMapData.set(apt.appointmentId!, apt);
          }
        });

        setAppointmentMap(appointmentMapData);
      }
    } catch (error) {
      console.error("Error al cargar datos:", error);
      AlertService.error("Error", "No se pudo cargar los datos");
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  const handleBackClick = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    router.push("/dashboard");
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
          <div className="spinner-border" role="status" style={{ color: "#6b4423" }} />
        </div>
        <Footer />
      </>
    );
  }

  return (
    <ProtectedRoute>
      <Navbar />

      <main className="py-5" style={{ backgroundColor: "#f8f9fa", minHeight: "calc(100vh - 120px)" }}>
        <div className="container">
          <a href="#" onClick={handleBackClick} className="btn btn-secondary mb-4">
            <i className="bi bi-arrow-left me-2"></i>
            Volver
          </a>

          {/* Información del Cliente */}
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
                    Mis Datos
                  </h5>
                </div>
                <div className="card-body p-4">
                  <p className="text-muted small mb-2">
                    <i className="bi bi-person-fill me-2"></i>
                    <strong>{clientName}</strong>
                  </p>
                  <hr />
                  <p className="text-muted small fw-bold mb-2">
                    <i className="bi bi-wallet2 me-2"></i>
                    Total Pagado
                  </p>
                  <p className="fw-bold" style={{ color: "#28a745", fontSize: "1.5rem" }}>
                    ₡{totalAmount.toLocaleString("es-CR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Estadísticas de Pagos */}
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
              </div>
            </div>
          </div>

          {/* Tabla de Pagos */}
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
                <i className="bi bi-receipt me-2"></i>
                Mi Historial de Pagos
              </h5>
            </div>

            <div className="card-body p-4">
              {/* Filtros */}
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

              {/* Tabla */}
              {filteredPayments.length === 0 ? (
                <div className="alert alert-info" role="alert">
                  <i className="bi bi-info-circle me-2"></i>
                  No hay pagos registrados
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
                        <th style={{ fontSize: "0.9rem" }}>Cita Asociada</th>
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
                                <span>
                                  <i className="bi bi-cash-coin me-1" style={{ color: "#28a745" }}></i>
                                  Efectivo
                                </span>
                              )}
                              {payment.paymentMethod === "Sinpe" && (
                                <span>
                                  <i className="bi bi-credit-card me-1" style={{ color: "#0066cc" }}></i>
                                  SINPE
                                </span>
                              )}
                              {!payment.paymentMethod && (
                                <span className="text-muted">-</span>
                              )}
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
    </ProtectedRoute>
  );
}
