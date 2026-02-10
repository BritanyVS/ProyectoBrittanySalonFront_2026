export interface Client {
  clientId?: number;
  name: string;
  email: string;
  phone?: string;
  pendingBalance?: number;
  imageUrl?: string;
  isActive?: boolean;
  createdAt?: Date;
}

export interface CreateClientRequest {
  name: string;
  email: string;
  phone?: string;
  password: string;
}

export interface UpdateClientRequest {
  name: string;
  email: string;
  phone?: string;
  isActive?: boolean;
  pendingBalance?: number;
  currentPassword?: string;
  newPassword?: string;
}
 

export interface ClientResponse {
  success: boolean;
  message: string;
  data?: Client | Client[];
}
 