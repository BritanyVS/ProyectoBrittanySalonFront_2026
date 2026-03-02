import {
  Employee,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  EmployeeResponse,
} from '@/models/Employee';
import { apiFetch } from '@/utils/apiFetch';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api';

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5268';

export class EmployeeService {

  static async getAllEmployees(): Promise<Employee[]> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/employees`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener empleados');
      }

      const result = await response.json();

      return Array.isArray(result)
        ? result.map((e: any) => ({
            employeeId: e.employeeId ?? e.id,
            name: e.name,
            email: e.email,
            phone: e.phone,
            specialty: e.specialty,
            isActive: e.isActive,
            createdAt: e.createdAt,
            imageUrl: (() => {
              const raw = e.imageUrl ?? e.image;
              if (!raw) return undefined;
              return raw.startsWith('http') ? raw : `${BACKEND_URL}${raw}`;
            })(),
          }))
        : [];
    } catch (error) {
      console.error('Error en getAllEmployees:', error);
      throw error;
    }
  }

  static async getEmployeeById(employeeId: number): Promise<Employee> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/employees/${employeeId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener empleado');
      }

      const result = await response.json();

      return {
        employeeId: result.employeeId ?? result.id,
        name: result.name,
        email: result.email,
        phone: result.phone ? Number(result.phone) : undefined,
        specialty: result.specialty,
        isActive: result.isActive,
        createdAt: result.createdAt,
        imageUrl: result.imageUrl || result.image
          ? `${BACKEND_URL}${result.imageUrl ?? result.image}`
          : undefined,
      };
    } catch (error) {
      console.error('Error en getEmployeeById:', error);
      throw error;
    }
  }

  static async createEmployee(
    employee: CreateEmployeeRequest,
    photoFile?: File
  ): Promise<Employee> {
    try {
      const formData = new FormData();

      Object.entries(employee).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });

      if (photoFile) {
        formData.append('image', photoFile);
      }

      const response = await apiFetch(`${API_BASE_URL}/employees`, {
        method: 'POST',
        headers: {
        },
        body: formData,
      });

      if (!response.ok) {
        const text = await response.text();
        let errorMessage = 'Error al crear empleado';
        
        try {
          const errorData = JSON.parse(text);
          if (errorData.errors && Array.isArray(errorData.errors)) {
            errorMessage = errorData.errors.join(', ');
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch {
          errorMessage = text || errorMessage;
        }
        
        throw new Error(errorMessage);
      }

      const result: EmployeeResponse = await response.json();
      return result.data as Employee;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Error al crear empleado');
    }
  }

  static async updateEmployee(
    employeeId: number,
    employee: UpdateEmployeeRequest,
    photoFile?: File
  ): Promise<Employee> {
    try {
      const formData = new FormData();

      Object.entries(employee).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          formData.append(key, String(value));
        }
      });

      if (photoFile) {
        formData.append('image', photoFile);
      }

      const response = await apiFetch(
        `${API_BASE_URL}/employees/${employeeId}`,
        {
          method: 'PUT',
          headers: {
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const text = await response.text();
        let errorMessage = 'Error al actualizar empleado';
        
        try {
          const errorData = JSON.parse(text);
          if (errorData.errors && Array.isArray(errorData.errors)) {
            errorMessage = errorData.errors.join(', ');
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch {
          errorMessage = text || errorMessage;
        }
        
        throw new Error(errorMessage);
      }

      if (response.status === 204) {
        return {} as Employee;
      }

      const text = await response.text();
      if (!text) {
        return {} as Employee;
      }

      const result: EmployeeResponse = JSON.parse(text);
      return result.data ?? (result as any);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Error al actualizar empleado');
    }
  }

  static async deleteEmployee(employeeId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/employees/${employeeId}`, {
        method: 'DELETE',
        headers: {
        },
      });

      if (!response.ok) {
        throw new Error('Error al eliminar empleado');
      }
    } catch (error) {
      console.error('Error en deleteEmployee:', error);
      throw error;
    }
  }

  static async deactivateEmployee(employeeId: number): Promise<Employee> {
    try {
      const response = await apiFetch(
        `${API_BASE_URL}/employees/${employeeId}/deactivate`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Error al desactivar empleado');
      }

      const text = await response.text();
      if (!text) {
        return { employeeId, isActive: false } as unknown as Employee;
      }
      
      const result: EmployeeResponse = JSON.parse(text);
      return result.data as Employee;
    } catch (error) {
      console.error('Error en deactivateEmployee:', error);
      throw error;
    }
  }
}
