export interface Service {
  serviceId?: number;
  serviceName: string;
  serviceDescription?: string;
  price: number;
  durationMinutes: number;
  imageUrl?: string;
  serviceType?: string;
  isActive?: boolean;
}

export interface CreateServiceRequest {
  serviceName: string;
  serviceDescription?: string;
  price: number;
  durationMinutes: number;
  imageUrl?: string;
  serviceType?: string;
}

export interface UpdateServiceRequest {
  serviceName: string;
  serviceDescription?: string;
  price: number;
  durationMinutes: number;
  imageUrl?: string;
  serviceType?: string;
  isActive: boolean;
}

export interface ServiceResponse {
  success: boolean;
  message: string;
  data?: Service | Service[];
}
