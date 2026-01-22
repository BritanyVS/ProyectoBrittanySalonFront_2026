export interface Employee {
  employeeId?: number;
  name: string;
  email: string;
  phone?: string;
  passwordHash?: string;
  specialty?: string;
  imageUrl?: string;
  isActive?: boolean;
  createdAt?: Date;
}

export interface CreateEmployeeRequest {
  name: string;
  email: string;
  phone?: string;
  password: string;
  specialty?: string;
  imageUrl?: string;
}

export interface UpdateEmployeeRequest {
  name: string;
  email: string;
  phone?: string;
  specialty?: string;
  imageUrl?: string;
  isActive: boolean;
}

export interface EmployeeResponse {
  success: boolean;
  message: string;
  data?: Employee | Employee[];
}
