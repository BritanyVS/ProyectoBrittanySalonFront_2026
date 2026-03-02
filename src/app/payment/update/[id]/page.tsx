"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import PaymentForm from "@/components/forms/PaymentForm";
import { PaymentService } from "@/services/payment.service";
import { Payment, PaymentCreateDto } from "@/models/Payment";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { AlertService } from "@/components/common/AlertService";
import { AppointmentService } from "@/services/appointment.service";
import { ClientService } from "@/services/client.service";

export default function UpdatePaymentPage() {
  const router = useRouter();
  const params = useParams();
  const paymentId = Number(params.id);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [clientName, setClientName] = useState<string>("");
  const [appointmentTotal, setAppointmentTotal] = useState<number | null>(null);

  useEffect(() => {
    loadPaymentData();
  }, [paymentId]);

  const loadPaymentData = async () => {
    try {
      setLoading(true);
      const paymentData = await PaymentService.getPaymentById(paymentId);
      setPayment(paymentData);

      if (paymentData.appointmentId) {
        const appointment = await AppointmentService.getAppointmentById(paymentData.appointmentId);
        setAppointmentTotal(appointment.totalCost ?? 0);
        if (appointment.clientId) {
          const client = await ClientService.getClientById(appointment.clientId);
          setClientName(client.name);
        }
      }
    } catch (err: any) {
      setError(err.message || "Error al cargar el pago");
      AlertService.error("Error", "No se pudo cargar el pago");
      setTimeout(() => router.push("/payment"), 2000);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (data: PaymentCreateDto) => {
    setSubmitting(true);
    setError(null);
    try {
      await PaymentService.updatePayment(paymentId, {
        paymentId,
        ...data,
      });

      AlertService.success("¡Éxito!", "Pago actualizado correctamente");
      setTimeout(() => {
        router.push("/payment");
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Error al actualizar el pago");
      AlertService.error("Error", err.message || "Error al actualizar el pago");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const hasChanges = (window as any).__formHasChanges?.();
    if (hasChanges) {
      const result = await AlertService.confirm(
        "¿Estás seguro?",
        "Si vuelves, los cambios se perderán",
        "Sí, volver",
        "No, continuar editando"
      );
      if (result) {
        router.push("/payment");
      }
    } else {
      router.push("/payment");
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="py-5">
          <div className="container text-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Cargando...</span>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!payment) {
    return (
      <>
        <Navbar />
        <main className="py-5">
          <div className="container">
            <div className="alert alert-danger">
              No se pudo cargar el pago solicitado
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="py-5">
        <div className="container">
          <a href="#" onClick={handleBackClick} className="btn btn-secondary mb-4">
            <i className="bi bi-arrow-left me-2"></i>
            Volver
          </a>
          {clientName && (
            <div className="mb-4">
              <div className="card p-3 shadow-sm" style={{ maxWidth: 480, margin: "0 auto" }}>
                <h5 className="mb-2">Cliente: {clientName}</h5>
                {appointmentTotal && (
                  <p>
                    <strong>Total de la cita:</strong> ₡
                    {appointmentTotal.toLocaleString("es-CR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
        <PaymentForm
          onSubmit={handleSubmit}
          loading={submitting}
          error={error}
          success={false}
          initialValues={{
            amount: payment.amount,
            paymentStatus: payment.paymentStatus,
            paymentDate: payment.paymentDate,
            paymentMethod: payment.paymentMethod,
            appointmentId: payment.appointmentId,
          }}
        />
      </main>

      <Footer />
    </>
  );
}
