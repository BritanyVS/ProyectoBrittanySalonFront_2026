import {
  Employee,
  CreateEmployeeRequest,
  UpdateEmployeeRequest,
  EmployeeResponse,
} from '@/models/Employee';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api';

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5268';

export class EmployeeService {

  static async getAllEmployees(): Promise<Employee[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/employees`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener empleados');
      }

      const result = await response.json();

      return Array.isArray(result)
        ? result.map((e: any) => ({
            employeeId: e.id,
            name: e.name,
            email: e.email,
            phone: e.phone,
            specialty: e.specialty,
            isActive: e.isActive,
            createdAt: e.createdAt,
            imageUrl: e.imageUrl || e.image
              ? `${BACKEND_URL}${e.imageUrl ?? e.image}`
              : undefined,
          }))
        : [];
    } catch (error) {
      console.error('Error en getAllEmployees:', error);
      throw error;
    }
  }

  static async getEmployeeById(employeeId: number): Promise<Employee> {
    try {
      const response = await fetch(`${API_BASE_URL}/employees/${employeeId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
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

      const response = await fetch(`${API_BASE_URL}/employees`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al crear empleado');
      }

      const result: EmployeeResponse = await response.json();
      return result.data as Employee;
    } catch (error) {
      console.error('Error en createEmployee:', error);
      throw error;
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

      const response = await fetch(
        `${API_BASE_URL}/employees/${employeeId}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || 'Error al actualizar empleado');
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
      console.error('Error en updateEmployee:', error);
      throw error;
    }
  }

  static async deleteEmployee(employeeId: number): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/employees/${employeeId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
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
      const response = await fetch(
        `${API_BASE_URL}/employees/${employeeId}/deactivate`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Error al desactivar empleado');
      }

<<<<<<< HEAD
      // Si la respuesta es 204 No Content o el cuerpo está vacío, retorna un objeto vacío
      if (response.status === 204) {
        return {} as Employee;
      }
      const text = await response.text();
      if (!text) {
        return {} as Employee;
      }
=======
      // Verificar si hay contenido antes de parsear JSON
      const text = await response.text();
      if (!text) {
        // Si no hay respuesta, retornar null o un objeto básico
        return { employeeId, isActive: false } as unknown as Employee;
      }

>>>>>>> Bri
      const result: EmployeeResponse = JSON.parse(text);
      return result.data as Employee;
    } catch (error) {
      console.error('Error en deactivateEmployee:', error);
      throw error;
    }
  }
}
