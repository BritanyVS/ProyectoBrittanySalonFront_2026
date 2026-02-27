export interface MonthlyRevenue {
  year: number;
  month: number;          // 1-12
  monthName: string;      // "Enero", "Febrero", etc.
  totalPayments: number;
  totalAmount: number;
  averagePayment: number;
}