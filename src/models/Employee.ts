
export interface Employee {
  employeeId?: number;
  name: string;
  email: string;
  phone?: number;
  specialty?: string;
  imageUrl?: string; 
  isActive?: boolean;
  createdAt?: Date;
}

export interface CreateEmployeeRequest {
  name: string;
  email: string;
  phone: number;
  password: string;
  specialty?: string;
}

export interface UpdateEmployeeRequest {
  name: string;
  email: string;
  phone?: number;
  specialty?: string;
  isActive: boolean;
  currentPassword?: string;
  newPassword?: string;
}

export interface EmployeeResponse {
  success: boolean;
  message: string;
  data?: Employee | Employee[];
}
