"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { AppointmentService } from "@/services/appointment.service";
import { ClientService } from "@/services/client.service";
import { PaymentService } from "@/services/payment.service";
import { Appointment } from "@/models/Appointment";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { AlertService } from "@/components/common/AlertService";
import "bootstrap/dist/css/bootstrap.min.css";

export default function AppointmentPaymentPage() {
  const router = useRouter();
  const params = useParams();
  const appointmentId = Number(params.appointmentId);

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [appointmentPendingBalance, setAppointmentPendingBalance] = useState<number | null>(null);
  const [clientPendingBalance, setClientPendingBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [abonAmount, setAbonoAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"Efectivo" | "Sinpe">("Efectivo");

  useEffect(() => {
    loadData();
  }, [appointmentId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const appointmentData = await AppointmentService.getAppointmentById(appointmentId);
      
      const aptBalance = await AppointmentService.getPendingBalance(appointmentId);
      
      const clientBalance = await AppointmentService.getPendingBalanceClient(appointmentId);
      
      setAppointment(appointmentData);
      setAppointmentPendingBalance(aptBalance || 0);
      setClientPendingBalance(clientBalance || 0);
    } catch (error) {
      AlertService.error("Error", "No se pudo cargar la información");
      console.error(error);
      setTimeout(() => router.back(), 2000);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!appointment || appointmentPendingBalance === null) return;

    const amount = parseFloat(abonAmount);

    if (!amount || amount <= 0) {
      AlertService.error("Cantidad inválida", "Ingresa un monto válido mayor a 0");
      return;
    }

    if (amount > appointmentPendingBalance) {
      AlertService.error(
        "Monto excedido",
        `El monto no puede superar el saldo pendiente de la cita: ₡${appointmentPendingBalance.toLocaleString()}`
      );
      return;
    }

    setProcessing(true);

    try {
      const isFullPayment = amount === appointmentPendingBalance;
      const paymentStatus = isFullPayment ? "Pagado" : "Abono";

      const paymentData: any = {
        amount: amount,
        paymentStatus: paymentStatus,
        paymentDate: new Date().toISOString().slice(0, 10),
        paymentMethod: paymentMethod,
        appointmentId: appointmentId
      };

      console.log('Registrando pago:', paymentData);
      await PaymentService.createPayment(paymentData);
      console.log('Pago registrado exitosamente');

      await new Promise(resolve => setTimeout(resolve, 500));

      const updatedAptBalance = await AppointmentService.getPendingBalance(appointmentId);
      const updatedClientBalance = await AppointmentService.getPendingBalanceClient(appointmentId);

      console.log('Saldo cita actualizado:', updatedAptBalance);
      console.log('Saldo cliente actualizado del endpoint:', updatedClientBalance);
      console.log('Cliente ID:', appointment.clientId);

      if (appointment.clientId && updatedClientBalance !== null) {
        console.log('Llamando a updateClientBalance con:', { clientId: appointment.clientId, balance: updatedClientBalance });
        try {
          await ClientService.updateClientBalance(appointment.clientId, updatedClientBalance);
          console.log(' Saldo del cliente actualizado en BD');
        } catch (updateError) {
          console.error('Error al actualizar saldo en BD:', updateError);

        }
      } else {
        console.warn(' No se puede actualizar saldo del cliente:', { 
          clientId: appointment.clientId, 
          updatedClientBalance 
        });
      }

      setAppointmentPendingBalance(updatedAptBalance || 0);
      setClientPendingBalance(updatedClientBalance || 0);

      AlertService.success(
        "¡Éxito!",
        isFullPayment
          ? "Pago total registrado correctamente"
          : `Abono de ₡${amount.toLocaleString()} registrado`
      );

      setAbonoAmount("");
      setTimeout(() => {
        router.back();
      }, 1500);
    } catch (error: any) {
      console.error('Error:', error);
      AlertService.error("Error", error.message || "Error al procesar el abono");
    } finally {
      setProcessing(false);
    }
  };

  const handleBackClick = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    router.back();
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

  if (!appointment) {
    return (
      <>
        <Navbar />
        <div className="container mt-5">
          <div className="alert alert-danger">
            No se pudo cargar la información de la cita
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const pendingBalance = appointmentPendingBalance || 0;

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
            {/* Información de la Cita */}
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
                    <i className="bi bi-calendar-check me-2"></i>
                    Información de Cita
                  </h5>
                </div>
                <div className="card-body p-4">
                  <p className="mb-3">
                    <strong>Fecha:</strong><br />
                    <i className="bi bi-calendar3 me-2"></i>
                    {new Date(appointment.appointmentDate!).toLocaleDateString("es-CR")}
                  </p>
                  <p className="mb-3">
                    <strong>Hora:</strong><br />
                    <i className="bi bi-clock me-2"></i>
                    {appointment.startTime?.substring(0, 5)} - {appointment.endTime?.substring(0, 5)}
                  </p>
                  <p className="mb-3">
                    <strong>Estado:</strong><br />
                    <span className={`badge bg-${
                      appointment.appointmentStatus === "Pendiente" ? "warning" :
                      appointment.appointmentStatus === "Completada" ? "success" : "danger"
                    }`}>
                      {appointment.appointmentStatus}
                    </span>
                  </p>
                  <hr />
                  <p className="text-muted small fw-bold mb-2">Saldo Pendiente de Cita</p>
                  <p className="fw-bold" style={{ color: "#dc3545", fontSize: "1.8rem" }}>
                    ₡{pendingBalance.toLocaleString("es-CR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Formulario de Abono */}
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
                    Registrar Abono
                  </h5>
                </div>

                <div className="card-body p-4">
                  {/* Información de Saldos */}
                  <div className="row mb-4 g-3">
                    <div className="col-md-6">
                      <div className="p-3 rounded" style={{ backgroundColor: "#fff3cd", border: "1px solid #ffc107" }}>
                        <p className="mb-2 text-muted small fw-bold">
                          <i className="bi bi-calendar me-2"></i>
                          Saldo de Cita
                        </p>
                        <p className="fw-bold" style={{ color: "#dc3545", fontSize: "1.5rem" }}>
                          ₡{pendingBalance.toLocaleString("es-CR", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="p-3 rounded" style={{ backgroundColor: "#e7f3ff", border: "1px solid #0066cc" }}>
                        <p className="mb-2 text-muted small fw-bold">
                          <i className="bi bi-person me-2"></i>
                          Saldo del Cliente
                        </p>
                        <p className="fw-bold" style={{ color: "#0066cc", fontSize: "1.5rem" }}>
                          ₡{(clientPendingBalance || 0).toLocaleString("es-CR", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit}>
                    {/* Monto del Abono */}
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
                          max={pendingBalance}
                          step={0.01}
                          value={abonAmount}
                          onChange={(e) => setAbonoAmount(e.target.value)}
                          placeholder="Ingresa el monto"
                          required
                          style={{ borderRadius: "0 8px 8px 0" }}
                        />
                      </div>
                      <small className="text-muted d-block mt-2">
                        Máximo: ₡{pendingBalance.toLocaleString("es-CR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </small>
                    </div>

                    {/* Previsualización de nuevo saldo */}
                    {abonAmount && (
                      <div className="row mb-4 g-3">
                        <div className="col-md-6">
                          <div className="p-3 rounded" style={{ backgroundColor: "#d4edda", border: "1px solid #28a745" }}>
                            <p className="mb-2 text-muted small fw-bold">Nuevo Saldo de Cita</p>
                            <p className="fw-bold" style={{ color: "#28a745", fontSize: "1.5rem" }}>
                              ₡{(pendingBalance - parseFloat(abonAmount || "0")).toLocaleString("es-CR", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="col-md-6">
                          <div className="p-3 rounded" style={{ backgroundColor: "#d4edda", border: "1px solid #28a745" }}>
                            <p className="mb-2 text-muted small fw-bold">Nuevo Saldo del Cliente</p>
                            <p className="fw-bold" style={{ color: "#28a745", fontSize: "1.5rem" }}>
                              ₡{((clientPendingBalance || 0) - parseFloat(abonAmount || "0")).toLocaleString("es-CR", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Método de Pago */}
                    <div className="mb-4">
                      <label className="form-label fw-bold" style={{ color: "#2c1810" }}>
                        Método de Pago
                      </label>
                      <div className="row g-2">
                        <div className="col-6">
                          <div
                            className="p-3 rounded border-2 cursor-pointer"
                            style={{
                              backgroundColor: paymentMethod === "Efectivo" ? "#d4f1d4" : "#fafafa",
                              borderColor: paymentMethod === "Efectivo" ? "#28a745" : "#e0e0e0",
                              cursor: "pointer",
                              transition: "all 0.3s",
                            }}
                            onClick={() => setPaymentMethod("Efectivo")}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.boxShadow = "0 4px 8px rgba(0,0,0,0.1)";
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
                              <label className="form-check-label fw-bold" htmlFor="cash" style={{ cursor: "pointer", width: "100%" }}>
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
                              backgroundColor: paymentMethod === "Sinpe" ? "#d1ecf1" : "#fafafa",
                              borderColor: paymentMethod === "Sinpe" ? "#17a2b8" : "#e0e0e0",
                              cursor: "pointer",
                              transition: "all 0.3s",
                            }}
                            onClick={() => setPaymentMethod("Sinpe")}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.boxShadow = "0 4px 8px rgba(0,0,0,0.1)";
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
                              <label className="form-check-label fw-bold" htmlFor="sinpe" style={{ cursor: "pointer", width: "100%" }}>
                                <i className="bi bi-phone me-2" style={{ color: "#17a2b8" }}></i>
                                Sinpe
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Mostrar si es pago total */}
                    {abonAmount && parseFloat(abonAmount) === pendingBalance && (
                      <div className="alert alert-success mb-4" role="alert">
                        <i className="bi bi-check-circle me-2"></i>
                        <strong>Pago Total:</strong> Este abono cubrirá todo el saldo pendiente de la cita
                      </div>
                    )}

                    {/* Botones */}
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
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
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
                  </form>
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

