"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PaymentForm from "@/components/forms/PaymentForm";
import { PaymentService } from "@/services/payment.service";
import { PaymentCreateDto } from "@/models/Payment";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { AlertService } from "@/components/common/AlertService";
import { AppointmentService } from "@/services/appointment.service";
import { ClientService } from "@/services/client.service";
 
export default function CreatePaymentPage() {
 const router = useRouter();
 const searchParams = useSearchParams();
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState<string | null>(null);
 const [success, setSuccess] = useState(false);
 const [pendingBalance, setPendingBalance] = useState<number | null>(null);
 const [clientName, setClientName] = useState<string>("");
 const [appointmentTotal, setAppointmentTotal] = useState<number | null>(null);

 const appointmentIdParam = searchParams?.get("appointmentId");
 const initialAppointmentId = appointmentIdParam ? Number(appointmentIdParam) : undefined;

 useEffect(() => {
  async function fetchClientBalance() {
    if (initialAppointmentId) {
      const appointment = await AppointmentService.getAppointmentById(initialAppointmentId);
      setAppointmentTotal(appointment.totalCost ?? 0);
      if (appointment.clientId) {
        const client = await ClientService.getClientById(appointment.clientId);
        setPendingBalance((client.pendingBalance ?? 0) as number);
        setClientName(client.name);
      }
    }
  }
  fetchClientBalance();
 }, [initialAppointmentId]);

 const handleSubmit = async (data: PaymentCreateDto) => {
   setLoading(true);
   setError(null);
   setSuccess(false);
   try {
     await PaymentService.createPayment(data);
     let appointmentClientId = initialAppointmentId;
     let appointmentTotal = 0;
     if (data.appointmentId) {
       const appointment = await AppointmentService.getAppointmentById(data.appointmentId);
       appointmentClientId = appointment.clientId;
       appointmentTotal = appointment.totalCost ?? 0;
     }
     if (appointmentClientId && appointmentTotal > 0 && data.amount < appointmentTotal) {
       const abono = appointmentTotal - data.amount;
       const client = await ClientService.getClientById(appointmentClientId);
       const nuevoSaldo = (client.pendingBalance || 0) + abono;
       await ClientService.updateClientBalance(appointmentClientId, nuevoSaldo);
     }
     if (data.appointmentId) {
       await AppointmentService.updateAppointmentStatus(data.appointmentId, "Completada");
     }
     setSuccess(true);
     setTimeout(() => {
       router.push("/payment");
     }, 1500);
   } catch (err: any) {
     setError(err.message || "Error al crear el pago");
   } finally {
     setLoading(false);
   }
 };

 const handleBackClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
   e.preventDefault();
   const hasChanges = (window as any).__formHasChanges?.();
   if (hasChanges) {
     const result = await AlertService.confirm(
       '¿Estás seguro?',
       'Si vuelves, los datos ingresados se perderán',
       'Sí, volver',
       'No, continuar creando'
     );
     if (result) {
       router.push('/dashboard');
     }
   } else {
     router.push('/dashboard');
   }
 };

	return (
           <>
             <Navbar />
             
             <main className="py-5">
               <div className="container">
                 <a href="#" onClick={handleBackClick} className="btn btn-secondary mb-4">
                   <i className="bi bi-arrow-left me-2"></i>
                   Volver
                 </a>
                 {initialAppointmentId && (
                   <div className="mb-4">
                     <div className="card p-3 shadow-sm" style={{ maxWidth: 480, margin: "0 auto" }}>
                       <h5 className="mb-2">Cliente: {clientName}</h5>
                       <p><strong>Saldo pendiente actual:</strong> ${pendingBalance?.toFixed(2) ?? "0.00"}</p>
                       <p><strong>Total de la cita:</strong> ${appointmentTotal?.toFixed(2) ?? "0.00"}</p>
                     </div>
                   </div>
                 )}
               </div>
                <PaymentForm 
                  onSubmit={handleSubmit} 
                  loading={loading} 
                  error={error} 
                  success={success}
                  initialValues={initialAppointmentId ? { appointmentId: initialAppointmentId } : {}}
                />
             </main>
             
             <Footer />
           </>
      );
}
