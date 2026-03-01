export interface DailyPayment {
  paymentId: number;
  appointmentId: number;
  clientId: number;
  clientName: string;
  amount: number;
  paymentDate: string;      
  paymentMethod: string;
  paymentStatus: string;
}