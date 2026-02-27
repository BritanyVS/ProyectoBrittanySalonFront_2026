import { AppointmentCreateDto, Appointment } from '@/models/Appointment';
import { apiFetch } from '@/utils/apiFetch';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:7227/api';

function authHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export class AppointmentService {
  
  static async createAppointment(dto: AppointmentCreateDto): Promise<{ appointmentId: number }> {
  try {
    const response = await apiFetch(`${API_BASE_URL}/appointments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(dto),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);

      let message = 'Error al crear la cita';

      if (errorData) {
        if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
          message = `${errorData.errors.join('\n• ')}`;
        }
        else if (errorData.message) {
          message = errorData.message;
        }
      }

      throw new Error(message);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error en createAppointment:', error);
    throw error;
  }
}


  static async getAllAppointments(clientId?: number): Promise<Appointment[]> {
    try {
      const url = clientId 
        ? `${API_BASE_URL}/appointments?clientId=${clientId}`
        : `${API_BASE_URL}/appointments`;
      
      const response = await apiFetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error('Error al obtener las citas');
      }

      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('Error en getAllAppointments:', error);
      throw error;
    }
  }

  static async getAppointmentsByClientId(clientId: number): Promise<Appointment[]> {
    const response = await apiFetch(`${API_BASE_URL}/appointments/by-client/${clientId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  }

  static async getAppointmentById(appointmentId: number): Promise<Appointment> {
    const response = await apiFetch(`${API_BASE_URL}/appointments/${appointmentId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
    });

    if (!response.ok) {
      throw new Error('Error al obtener los detalles de la cita');
    }

    const data = await response.json();
    return data;
  }

  static async updateAppointment(appointmentId: number, dto: AppointmentCreateDto): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/appointments/${appointmentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(dto),
      });

      if (!response.ok) {
      const errorData = await response.json().catch(() => null);

      let message = 'Error al crear la cita';

      if (errorData) {
        if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
          message = `${errorData.errors.join('\n• ')}`;
        }
        else if (errorData.message) {
          message = errorData.message;
        }
      }

      throw new Error(message);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error en updateAppointment:', error);
    throw error;
  }
  }

  static async updateAppointmentStatus(appointmentId: number, status: string): Promise<void> {
    try {
      console.log('Actualizando cita', appointmentId, 'a estado:', status);
      
      if (status === 'Completada' || status === 'Completed') {
        const response = await apiFetch(`${API_BASE_URL}/appointments/${appointmentId}/complete`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error response:', errorText);
          throw new Error('Error al completar la cita');
        }
        
        console.log('Cita completada exitosamente');
        return;
      }
      
      throw new Error('Operación no soportada para este estado');
    } catch (error) {
      console.error('Error en updateAppointmentStatus:', error);
      throw error;
    }
  }

  static async cancelAppointment(appointmentId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/appointments/${appointmentId}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error('Error al cancelar la cita');
      }
    } catch (error) {
      console.error('Error en cancelAppointment:', error);
      throw error;
    }
  }

  static async getPendingBalance(appointmentId: number): Promise<number | null> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/appointments/${appointmentId}/pending-balance`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
      });

      if (!response.ok) {
        console.warn(`No se pudo obtener saldo pendiente para cita ${appointmentId}`);
        return null;
      }

      const data = await response.json();
      return data?.pendingBalance ?? null;
    } catch (error) {
      console.warn(`Error en getPendingBalance para cita ${appointmentId}:`, error);
      return null;
    }
  }

  static async updateAppointmentPendingBalance(appointmentId: number, pendingBalance: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/appointments/${appointmentId}/pending-balance`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ pendingBalance }),
      });

      if (!response.ok) {
        throw new Error('Error al actualizar saldo pendiente de la cita');
      }
    } catch (error) {
      console.error('Error en updateAppointmentPendingBalance:', error);
      throw error;
    }
  }

  static async checkTimeSlotAvailability(
    startTime: string, 
    endTime: string, 
    serviceIds: number[],
    excludeAppointmentId?: number
  ): Promise<{ available: boolean; conflicts?: { serviceName: string; serviceId: number }[] }> {
    try {
      const allAppointments = await this.getAllAppointments();
      
      const requestStart = new Date(startTime);
      const requestEnd = new Date(endTime);
      
      const conflicts: { serviceName: string; serviceId: number }[] = [];
      
      const validStatuses = ['Pendiente', 'Confirmada', 'Scheduled', 'Pending', 'Confirmed'];
      
      const appointmentsWithTimeConflict: Appointment[] = [];
      
      for (const appointment of allAppointments) {
        if (excludeAppointmentId && appointment.appointmentId === excludeAppointmentId) {
          continue;
        }
        
        if (!appointment.isActive) {
          continue;
        }
        
        const status = appointment.appointmentStatus?.toLowerCase() || '';
        const isValidStatus = validStatuses.some(s => s.toLowerCase() === status);
        
        if (!isValidStatus) {
          continue;
        }
        
        const appointmentStart = new Date(appointment.startTime);
        const appointmentEnd = new Date(appointment.endTime);
        
        const hasTimeOverlap = requestStart < appointmentEnd && requestEnd > appointmentStart;
        
        if (hasTimeOverlap) {
          appointmentsWithTimeConflict.push(appointment);
        }
      }
      
      for (const appointment of appointmentsWithTimeConflict) {
        try {
          const fullAppointment = await this.getAppointmentById(appointment.appointmentId!);
          
          if (fullAppointment.services && fullAppointment.services.length > 0) {
            for (const service of fullAppointment.services) {
              if (serviceIds.includes(service.serviceId)) {
                const existingConflict = conflicts.find(c => c.serviceId === service.serviceId);
                if (!existingConflict) {
                  conflicts.push({
                    serviceName: service.serviceName,
                    serviceId: service.serviceId
                  });
                }
              }
            }
          }
        } catch (err) {
          console.warn(`No se pudo obtener detalles de cita ${appointment.appointmentId}:`, err);
        }
      }
      
      return {
        available: conflicts.length === 0,
        conflicts: conflicts.length > 0 ? conflicts : undefined
      };
    } catch (error) {
      console.error('Error en checkTimeSlotAvailability:', error);
      throw error;
    }
  }

  static async getPendingBalanceClient(appointmentId: number): Promise<number | null> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/appointments/${appointmentId}/pending-balance-client`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
      });

      if (!response.ok) {
        console.warn(`No se pudo obtener saldo del cliente para cita ${appointmentId}`);
        return null;
      }

      const data = await response.json();
      return data?.pendingBalance ?? null;
    } catch (error) {
      console.warn(`Error en getPendingBalanceClient para cita ${appointmentId}:`, error);
      return null;
    }
  }

  static async changeAppointmentStatus(appointmentId: number, newStatus: string): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/appointments/${appointmentId}/change-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ newStatus }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || 'Error al cambiar el estado de la cita');
      }
    } catch (error) {
      console.error('Error en changeAppointmentStatus:', error);
      throw error;
    }
  }
}
