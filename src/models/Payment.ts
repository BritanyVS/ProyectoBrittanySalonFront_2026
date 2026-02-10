export interface Payment {
  paymentId: number;
  amount: number;
  paymentStatus?: string;
  paymentDate: string;
  paymentMethod?: string;
  isActive: boolean;
  appointmentId?: number;
} 

export interface PaymentCreateDto {
  amount: number;
  paymentStatus?: string;
  paymentDate?: string;
  paymentMethod?: string;
  appointmentId?: number;
}

export interface PaymentUpdateDto {
  paymentId: number;
  amount?: number;
  paymentStatus?: string;
  paymentDate?: string;
  paymentMethod?: string;
  isActive?: boolean;
  appointmentId?: number;
}