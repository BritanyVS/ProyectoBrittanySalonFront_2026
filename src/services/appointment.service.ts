import { AppointmentCreateDto, Appointment } from '@/models/Appointment';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:5001/api';

export class AppointmentService {
  
  static async createAppointment(dto: AppointmentCreateDto): Promise<{ appointmentId: number }> {
    try {
      const response = await fetch(`${API_BASE_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dto),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || 'Error al crear la cita');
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
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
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
}
