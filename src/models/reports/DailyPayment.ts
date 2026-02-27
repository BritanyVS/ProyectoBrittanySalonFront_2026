export interface DailyPayment {
  paymentId: number;
  appointmentId: number;
  clientId: number;
  clientName: string;
  amount: number;
  paymentDate: string;       // viene como ISO string desde el API
  paymentMethod: string;
  paymentStatus: string;
}