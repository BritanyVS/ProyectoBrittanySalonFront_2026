import { Employee, CreateEmployeeRequest, UpdateEmployeeRequest, EmployeeResponse } from '@/models/Employee';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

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
      const data: EmployeeResponse = await response.json();
      return Array.isArray(data.data) ? data.data : [];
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

      const data: EmployeeResponse = await response.json();
      return data.data as Employee;
    } catch (error) {
      console.error('Error en getEmployeeById:', error);
      throw error;
    }
  }

  static async createEmployee(employee: CreateEmployeeRequest): Promise<Employee> {
    try {
      const response = await fetch(`${API_BASE_URL}/employees`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(employee),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al crear empleado');
      }

      const data: EmployeeResponse = await response.json();
      return data.data as Employee;
    } catch (error) {
      console.error('Error en createEmployee:', error);
      throw error;
    }
  }


  static async updateEmployee(
    employeeId: number,
    employee: UpdateEmployeeRequest
  ): Promise<Employee> {
    try {
      const response = await fetch(`${API_BASE_URL}/employees/${employeeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(employee),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al actualizar empleado');
      }

      const data: EmployeeResponse = await response.json();
      return data.data as Employee;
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
          'Content-Type': 'application/json',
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
      const response = await fetch(`${API_BASE_URL}/employees/${employeeId}/deactivate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al desactivar empleado');
      }

      const data: EmployeeResponse = await response.json();
      return data.data as Employee;
    } catch (error) {
      console.error('Error en deactivateEmployee:', error);
      throw error;
    }
  }
}
