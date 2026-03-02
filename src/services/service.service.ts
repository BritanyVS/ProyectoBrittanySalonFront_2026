import { Service, CreateServiceRequest, UpdateServiceRequest, ServiceResponse } from '@/models/Service';
import { apiFetch } from '@/utils/apiFetch';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:5001/api';
const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'https://localhost:5001';

export class ServiceService {

  static async getFeaturedServices(): Promise<Service[]> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/services/featured`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Error al obtener servicios destacados');
      }
      
      const data = await response.json();
      
      let services: Service[] = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
      
      services = services.map(service => ({
        ...service,
        imageUrl: service.imageUrl ? `${BACKEND_URL}${service.imageUrl}` : undefined
      }));
      
      return services;
    } catch (error) {
      console.error('Error en getFeaturedServices:', error);
      throw error;
    }
  }

  static async getAllServices(onlyActive: boolean = true, useAuth: boolean = true): Promise<Service[]> {
    try {
      if (!useAuth) {
        const response = await fetch(`${API_BASE_URL}/services?onlyActive=${onlyActive}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (!response.ok) {
          throw new Error('Error al obtener servicios');
        }
        
        const data = await response.json();
        
        let services: Service[] = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
        
        services = services.map(service => ({
          ...service,
          imageUrl: service.imageUrl ? `${BACKEND_URL}${service.imageUrl}` :undefined
        }));
        
        return services;
      }
      
      const response = await apiFetch(`${API_BASE_URL}/services?onlyActive=${onlyActive}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Error al obtener servicios');
      }
      
      const data = await response.json();
      
      let services: Service[] = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
      
      services = services.map(service => ({
        ...service,
        imageUrl: service.imageUrl ? `${BACKEND_URL}${service.imageUrl}` : undefined
      }));
      
      return services;
    } catch (error) {
      console.error('Error en getAllServices:', error);
      throw error;
    }
  }

  static async getServiceById(serviceId: number): Promise<Service> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener servicio');
      }

      const service = await response.json();
      
      if (service.imageUrl) {
        service.imageUrl = `${BACKEND_URL}${service.imageUrl}`;
      }
      
      return service as Service;
    } catch (error) {
      console.error('Error en getServiceById:', error);
      throw error;
    }
  }

  static async createService(service: CreateServiceRequest): Promise<Service> {
    try {
      const formData = new FormData();
      formData.append('serviceName', service.serviceName);
      formData.append('price', service.price.toString());
      formData.append('durationMinutes', service.durationMinutes.toString());
      
      if (service.serviceDescription) {
        formData.append('serviceDescription', service.serviceDescription);
      }
      if (service.serviceType) {
        formData.append('serviceType', service.serviceType);
      }
      if (service.image) {
        formData.append('image', service.image);
      }

      const response = await apiFetch(`${API_BASE_URL}/services`, {
        method: 'POST',
        headers: {
        },
        body: formData,
      });

      if (!response.ok) {
        let errorMessage = 'Error al crear servicio';
        const contentType = response.headers.get('content-type');
        
        try {
          if (contentType && contentType.includes('application/json')) {
            const error = await response.json();
            errorMessage = error.message || errorMessage;
          } else {
            const textError = await response.text();
            errorMessage = textError || errorMessage;
          }
        } catch {
          errorMessage = 'Error al procesar la respuesta del servidor';
        }
        throw new Error(errorMessage);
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
  ): Promise<void> {
    try {
      const formData = new FormData();
      formData.append('serviceName', service.serviceName);
      formData.append('price', service.price.toString());
      formData.append('durationMinutes', service.durationMinutes.toString());
      formData.append('isActive', service.isActive.toString());
      
      if (service.serviceDescription) {
        formData.append('serviceDescription', service.serviceDescription);
      }
      if (service.serviceType) {
        formData.append('serviceType', service.serviceType);
      }
      if (service.image) {
        formData.append('image', service.image);
      }

      const response = await apiFetch(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'PUT',
        headers: {
        },
        body: formData,
      });

      if (!response.ok) {
        let errorMessage = 'Error al actualizar servicio';
        const contentType = response.headers.get('content-type');
        
        try {
          if (contentType && contentType.includes('application/json')) {
            const error = await response.json();
            errorMessage = error.message || errorMessage;
          } else {
            const textError = await response.text();
            errorMessage = textError || errorMessage;
          }
        } catch {
          errorMessage = 'Error al procesar la respuesta del servidor';
        }
        throw new Error(errorMessage);
      }
      return;
    } catch (error) {
      console.error('Error en updateService:', error);
      throw error;
    }
  }

  static async deleteService(serviceId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/services/${serviceId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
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

  static async deactivateService(serviceId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/services/${serviceId}/deactivate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Error al desactivar servicio');
      }

      return;
    } catch (error) {
      console.error('Error en deactivateService:', error);
      throw error;
    }
  }

  static async activateService(serviceId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/services/${serviceId}/activate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Error al activar servicio');
      }

      return;
    } catch (error) {
      console.error('Error en activateService:', error);
      throw error;
    }
  }
}
