export interface DailyPayment {
  paymentId: number;
  amount: number;
  paymentDate: string;
  clientName?: string;
}