export interface Appointment {
  appointmentId: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentStatus: string;
  totalCost: number;
  clientId: number;
  isActive: boolean;
  client?: {
    clientId: number;
    fullName: string;
    email: string;
    phone: string;
  };
  services?: {
    serviceId: number;
    serviceName: string;
    servicePrice: number;
  }[];
  products?: {
    productId: number;
    productName: string;
  }[];
}

export interface AppointmentServiceCreateDto {
  serviceId: number;
}

export interface AppointmentProductCreateDto {
  productId: number;
}

export interface AppointmentCreateDto {
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentStatus?: string;
  clientId: number;
  services: AppointmentServiceCreateDto[];
  products: AppointmentProductCreateDto[];
  hairLengthOption?: number | null;
}

export interface AppointmentFormData {
  fullName: string;
  phone: string;
  email: string;
  date: string;
  time: string;
  serviceId: number | null;
  notes: string;
}
