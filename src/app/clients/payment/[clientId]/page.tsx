"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { ClientService } from "@/services/client.service";
import { AppointmentService } from "@/services/appointment.service";
import { PaymentService } from "@/services/payment.service";
import { Client } from "@/models/Client";
import { Appointment } from "@/models/Appointment";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { AlertService } from "@/components/common/AlertService";
import "bootstrap/dist/css/bootstrap.min.css";

export default function ClientPaymentPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = Number(params.clientId);

  const [client, setClient] = useState<Client | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [abonAmount, setAbonoAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"Efectivo" | "Sinpe">("Efectivo");
  const [calculatedTotalBalance, setCalculatedTotalBalance] = useState(0);

  useEffect(() => {
    loadData();
  }, [clientId]);

  const calculateTotalPendingBalance = (appointments: Appointment[]) => {
    return appointments.reduce((total, appointment) => {
      return total + (appointment.pendingBalance || 0);
    }, 0);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [clientData, appointmentsData] = await Promise.all([
        ClientService.getClientById(clientId),
        AppointmentService.getAppointmentsByClientId(clientId)
      ]);
      
      setClient(clientData);
      
      const appointmentsWithBalance = await Promise.all(
        appointmentsData.map(async (apt) => ({
          ...apt,
          pendingBalance: await AppointmentService.getPendingBalance(apt.appointmentId!)
        }))
      );
      
      setAppointments(appointmentsWithBalance);
      const totalBalance = calculateTotalPendingBalance(appointmentsWithBalance);
      setCalculatedTotalBalance(totalBalance);
    } catch (error) {
      AlertService.error("Error", "No se pudo cargar la información del cliente");
      console.error(error);
      setTimeout(() => router.push("/clients"), 2000);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!client || !selectedAppointment) {
      AlertService.error("Error", "Debes seleccionar una cita");
      return;
    }

    if (selectedAppointment.appointmentStatus === "Cancelada") {
      AlertService.error("Error", "No se puede registrar un pago para una cita cancelada");
      return;
    }

    if (selectedAppointment.appointmentStatus !== "Confirmada" && 
        selectedAppointment.appointmentStatus !== "Completada con saldo pendiente") {
      AlertService.error("Error", "Solo se puede abonar a citas confirmadas o con saldo pendiente");
      return;
    }

    const amount = parseFloat(abonAmount);

    if (!amount || amount <= 0) {
      AlertService.error("Cantidad inválida", "Ingresa un monto válido mayor a 0");
      return;
    }

    const pendingBalance = selectedAppointment.pendingBalance || 0;

    if (amount > pendingBalance) {
      AlertService.error(
        "Monto excedido",
        `El monto no puede superar el saldo pendiente de la cita: ₡${pendingBalance.toLocaleString()}`
      );
      return;
    }

    setProcessing(true);

    try {
      const isFullPayment = amount === pendingBalance;
      const paymentStatus = isFullPayment ? "Pagado" : "Abono";

      const paymentData: any = {
        amount: amount,
        paymentStatus: paymentStatus,
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMethod: paymentMethod,
        appointmentId: selectedAppointment.appointmentId
      };

      await PaymentService.createPayment(paymentData);

      await new Promise(resolve => setTimeout(resolve, 500));

      const updatedBalance = await AppointmentService.getPendingBalance(
        selectedAppointment.appointmentId!
      );

      const newStatus = (updatedBalance === 0 || updatedBalance === null)
        ? 'Finalizada' 
        : 'Completada con saldo pendiente';
      
      await AppointmentService.changeAppointmentStatus(
        selectedAppointment.appointmentId!,
        newStatus
      );

      const currentClientBalance = client.pendingBalance || 0;
      const newClientBalance = Math.max(0, currentClientBalance - amount);
      await ClientService.updateClientBalance(clientId, newClientBalance);

      AlertService.success(
        "¡Éxito!",
        isFullPayment
          ? "Pago total registrado correctamente"
          : `Abono de ₡${amount.toLocaleString()} registrado a la cita`
      );

      setTimeout(() => {
        router.push(`/clients/payments/${clientId}?refreshed=1`);
      }, 1500);
    } catch (error: any) {
      console.error('Error completo:', error);
      AlertService.error("Error", error.message || "Error al procesar el abono");
    } finally {
      setProcessing(false);
    }
  };

  const handleBackClick = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    router.push("/clients/payments/" + clientId);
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

  const selectedBalance = selectedAppointment?.pendingBalance || 0;
  const appointmentsWithPending = appointments.filter(apt => 
    apt.pendingBalance && 
    apt.pendingBalance > 0 && 
    (apt.appointmentStatus === "Confirmada" || apt.appointmentStatus === "Completada con saldo pendiente")
  );

  return (
    <>
      <Navbar />

      <main className="py-5">
        <div className="container">
          <a href="#" onClick={handleBackClick} className="btn btn-secondary mb-4">
            <i className="bi bi-arrow-left me-2"></i>
            Volver
          </a>

          <div className="row g-4">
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
                  <hr />
                  <p className="text-muted small fw-bold mb-2">Saldo Total Pendiente</p>
                  <p className="fw-bold" style={{ color: "#dc3545", fontSize: "1.5rem" }}>
                    ₡{calculatedTotalBalance.toLocaleString("es-CR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
              </div>
            </div>

            <div className="col-lg-8">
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
                    <i className="bi bi-wallet2 me-2"></i>
                    Abonar a Cita
                  </h5>
                </div>

                <div className="card-body p-4">
                  {appointmentsWithPending.length === 0 ? (
                    <div className="alert alert-info" role="alert">
                      <i className="bi bi-info-circle me-2"></i>
                      No hay citas con saldo pendiente
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit}>
                      <div className="mb-4">
                        <label className="form-label fw-bold" style={{ color: "#2c1810" }}>
                          <i className="bi bi-calendar-check me-2"></i>
                          Seleccionar Cita
                        </label>
                        <div className="table-responsive">
                          <table className="table table-hover">
                            <thead className="table-light">
                              <tr>
                                <th style={{ width: "50px" }}></th>
                                <th>Fecha</th>
                                <th>Saldo Pendiente</th>
                              </tr>
                            </thead>
                            <tbody>
                              {appointmentsWithPending.map((apt) => (
                                <tr
                                  key={apt.appointmentId}
                                  onClick={() => {
                                    setSelectedAppointment(apt);
                                    setAbonoAmount("");
                                  }}
                                  style={{
                                    cursor: "pointer",
                                    backgroundColor:
                                      selectedAppointment?.appointmentId === apt.appointmentId
                                        ? "#f0f0f0"
                                        : "transparent",
                                  }}
                                >
                                  <td>
                                    <div className="form-check">
                                      <input
                                        className="form-check-input"
                                        type="radio"
                                        name="appointment"
                                        checked={selectedAppointment?.appointmentId === apt.appointmentId}
                                        onChange={() => setSelectedAppointment(apt)}
                                      />
                                    </div>
                                  </td>
                                  <td>
                                    <i className="bi bi-calendar3 me-2"></i>
                                    {new Date(apt.appointmentDate!).toLocaleDateString("es-CR")}
                                  </td>
                                  <td className="fw-bold" style={{ color: "#dc3545" }}>
                                    ₡{(apt.pendingBalance || 0).toLocaleString("es-CR", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {selectedAppointment && (
                        <>
                          <div className="row mb-4 g-3">
                            <div className="col-md-6">
                              <div
                                className="p-3 rounded"
                                style={{ backgroundColor: "#fff3cd", border: "1px solid #ffc107" }}
                              >
                                <p className="mb-2 text-muted small fw-bold">Saldo Pendiente de Cita</p>
                                <p className="fw-bold" style={{ color: "#dc3545", fontSize: "1.5rem" }}>
                                  ₡{selectedBalance.toLocaleString("es-CR", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </p>
                              </div>
                            </div>
                            {abonAmount && (
                              <div className="col-md-6">
                                <div
                                  className="p-3 rounded"
                                  style={{ backgroundColor: "#d4edda", border: "1px solid #28a745" }}
                                >
                                  <p className="mb-2 text-muted small fw-bold">Nuevo Saldo</p>
                                  <p className="fw-bold" style={{ color: "#28a745", fontSize: "1.5rem" }}>
                                    ₡{(selectedBalance - parseFloat(abonAmount || "0")).toLocaleString(
                                      "es-CR",
                                      {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      }
                                    )}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="mb-4">
                            <label className="form-label fw-bold" style={{ color: "#2c1810" }}>
                              Monto a Abonar
                            </label>
                            <div className="input-group">
                              <span className="input-group-text">₡</span>
                              <input
                                type="number"
                                className="form-control"
                                min={0.01}
                                max={selectedBalance}
                                step={0.01}
                                value={abonAmount}
                                onChange={(e) => setAbonoAmount(e.target.value)}
                                placeholder="Ingresa el monto"
                                required
                                style={{ borderRadius: "0 8px 8px 0" }}
                              />
                            </div>
                            <small className="text-muted d-block mt-2">
                              Máximo: ₡{selectedBalance.toLocaleString("es-CR", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </small>
                          </div>

                          <div className="mb-4">
                            <label className="form-label fw-bold" style={{ color: "#2c1810" }}>
                              Método de Pago
                            </label>
                            <div className="row g-2">
                              <div className="col-6">
                                <div
                                  className="p-3 rounded border-2 cursor-pointer"
                                  style={{
                                    backgroundColor:
                                      paymentMethod === "Efectivo" ? "#d4f1d4" : "#fafafa",
                                    borderColor:
                                      paymentMethod === "Efectivo" ? "#28a745" : "#e0e0e0",
                                    cursor: "pointer",
                                    transition: "all 0.3s",
                                  }}
                                  onClick={() => setPaymentMethod("Efectivo")}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.boxShadow =
                                      "0 4px 8px rgba(0,0,0,0.1)";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.boxShadow = "none";
                                  }}
                                >
                                  <div className="form-check">
                                    <input
                                      className="form-check-input"
                                      type="radio"
                                      name="paymentMethod"
                                      id="cash"
                                      value="Efectivo"
                                      checked={paymentMethod === "Efectivo"}
                                      onChange={() => setPaymentMethod("Efectivo")}
                                    />
                                    <label
                                      className="form-check-label fw-bold"
                                      htmlFor="cash"
                                      style={{ cursor: "pointer", width: "100%" }}
                                    >
                                      <i className="bi bi-cash-coin me-2" style={{ color: "#28a745" }}></i>
                                      Efectivo
                                    </label>
                                  </div>
                                </div>
                              </div>
                              <div className="col-6">
                                <div
                                  className="p-3 rounded border-2 cursor-pointer"
                                  style={{
                                    backgroundColor:
                                      paymentMethod === "Sinpe" ? "#d1ecf1" : "#fafafa",
                                    borderColor:
                                      paymentMethod === "Sinpe" ? "#17a2b8" : "#e0e0e0",
                                    cursor: "pointer",
                                    transition: "all 0.3s",
                                  }}
                                  onClick={() => setPaymentMethod("Sinpe")}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.boxShadow =
                                      "0 4px 8px rgba(0,0,0,0.1)";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.boxShadow = "none";
                                  }}
                                >
                                  <div className="form-check">
                                    <input
                                      className="form-check-input"
                                      type="radio"
                                      name="paymentMethod"
                                      id="sinpe"
                                      value="Sinpe"
                                      checked={paymentMethod === "Sinpe"}
                                      onChange={() => setPaymentMethod("Sinpe")}
                                    />
                                    <label
                                      className="form-check-label fw-bold"
                                      htmlFor="sinpe"
                                      style={{ cursor: "pointer", width: "100%" }}
                                    >
                                      <i className="bi bi-phone me-2" style={{ color: "#17a2b8" }}></i>
                                      Sinpe
                                    </label>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {abonAmount && parseFloat(abonAmount) === selectedBalance && (
                            <div className="alert alert-success mb-4" role="alert">
                              <i className="bi bi-check-circle me-2"></i>
                              <strong>Pago Total:</strong> Este abono cubrirá todo el saldo pendiente de la
                              cita
                            </div>
                          )}

                          <div className="d-flex gap-2 justify-content-end">
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={handleBackClick}
                              disabled={processing}
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              className="btn fw-bold"
                              disabled={processing || !abonAmount}
                              style={{
                                backgroundColor: "#6b4423",
                                color: "white",
                              }}
                            >
                              {processing ? (
                                <>
                                  <span
                                    className="spinner-border spinner-border-sm me-2"
                                    role="status"
                                    aria-hidden="true"
                                  ></span>
                                  Procesando...
                                </>
                              ) : (
                                <>
                                  <i className="bi bi-check-circle me-2"></i>
                                  Registrar Abono
                                </>
                              )}
                            </button>
                          </div>
                        </>
                      )}
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
