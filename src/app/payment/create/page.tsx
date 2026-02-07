"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PaymentForm from "@/components/forms/PaymentForm";
import { PaymentService } from "@/services/payment.service";
import { PaymentCreateDto } from "@/models/Payment";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { AlertService } from "@/components/common/AlertService";

export default function CreatePaymentPage() {
 const router = useRouter();
 const searchParams = useSearchParams();
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState<string | null>(null);
 const [success, setSuccess] = useState(false);

 const appointmentIdParam = searchParams?.get("appointmentId");
 const initialAppointmentId = appointmentIdParam ? Number(appointmentIdParam) : undefined;

 const handleSubmit = async (data: PaymentCreateDto) => {
   setLoading(true);
   setError(null);
   setSuccess(false);
   try {
     await PaymentService.createPayment(data);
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
 