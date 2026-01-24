import { Service, CreateServiceRequest, UpdateServiceRequest, ServiceResponse } from '@/models/Service';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:5001/api';

export class ServiceService {

  static async getAllServices(): Promise<Service[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/services`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
    if (!response.ok) {
        throw new Error('Error al obtener servicios');
      }
      const data: ServiceResponse = await response.json();
      return Array.isArray(data.data) ? data.data : [];
    } catch (error) {
      console.error('Error en getAllServices:', error);
      throw error;
    }
  }

  static async getServiceById(serviceId: number): Promise<Service> {
    try {
      const response = await fetch(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener servicio');
      }

      const data: ServiceResponse = await response.json();
      return data.data as Service;
    } catch (error) {
      console.error('Error en getServiceById:', error);
      throw error;
    }
  }

  static async createService(service: CreateServiceRequest): Promise<Service> {
    try {
      const response = await fetch(`${API_BASE_URL}/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(service),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al crear servicio');
      }

      const data: ServiceResponse = await response.json();
      return data.data as Service;
    } catch (error) {
      console.error('Error en createService:', error);
      throw error;
    }
  }

  static async updateService(
    serviceId: number,
    service: UpdateServiceRequest
  ): Promise<Service> {
    try {
      const response = await fetch(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(service),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Error al actualizar servicio');
      }

      const data: ServiceResponse = await response.json();
      return data.data as Service;
    } catch (error) {
      console.error('Error en updateService:', error);
      throw error;
    }
  }

  static async deleteService(serviceId: number): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al eliminar servicio');
      }
    } catch (error) {
      console.error('Error en deleteService:', error);
      throw error;
    }
  }

  static async deactivateService(serviceId: number): Promise<Service> {
    try {
      const response = await fetch(`${API_BASE_URL}/services/${serviceId}/deactivate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al desactivar servicio');
      }

      const data: ServiceResponse = await response.json();
      return data.data as Service;
    } catch (error) {
      console.error('Error en deactivateService:', error);
      throw error;
    }
  }
}
