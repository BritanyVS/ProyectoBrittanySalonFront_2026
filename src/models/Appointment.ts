export interface Appointment {
  appointmentId: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentStatus?: string | null;
  totalCost?: number | null;
  clientId: number;
  isActive: boolean;
  hairLengthOption?: number | null;
  pendingBalance?: number | null;

  client?: {
    clientId: number;
    name: string;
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
    price: number;
    quantity: number;
  }[];
}


export interface AppointmentServiceCreateDto {
  serviceId: number;
}

export interface AppointmentProductCreateDto {
  productId: number;
  quantity: number;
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
export interface AppointmentReadDto {
  appointmentId: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentStatus: string;
  totalCost: number;
  isActive: boolean;
  clientId: number;
  clientName: string;
  hairLengthOption?: number | null;
  pendingBalance?: number | null;
}