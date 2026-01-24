
export interface Employee {
  employeeId?: number;
  name: string;
  email: string;
  phone?: number;
  specialty?: string;
  imageUrl?: string;   // ruta/URL que devuelve el backend
  isActive?: boolean;
  createdAt?: Date;
}

export interface CreateEmployeeRequest {
  name: string;
  email: string;
  phone: number;
  password: string;
  specialty?: string;
  // image se envía como FormData, no como parte del JSON
}

export interface UpdateEmployeeRequest {
  name: string;
  email: string;
  phone?: number;
  specialty?: string;
  isActive: boolean;
  // image se envía como FormData, no como parte del JSON
}

export interface EmployeeResponse {
  success: boolean;
  message: string;
  data?: Employee | Employee[];
}
