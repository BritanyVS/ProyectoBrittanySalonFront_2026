import { Payment, PaymentCreateDto, PaymentUpdateDto } from '../models/Payment';
import { apiFetch } from '@/utils/apiFetch';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api';

export class PaymentService {
  static async getAllPayments(): Promise<Payment[]> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/payments`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Error al obtener pagos');
      }
      return await response.json();
    } catch (error) {
      console.error('Error en obtener pagos:', error);
      throw error;
    }
  }

  static async getPaymentsByStatus(active: boolean): Promise<Payment[]> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/payments/by-status?active=${active}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Error al obtener pagos');
      }
      return await response.json();
    } catch (error) {
      console.error('Error en obtener pagos:', error);
      throw error;
    }
  }

  static async getPaymentById(paymentId: number): Promise<Payment> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/payments/${paymentId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Error al obtener pago');
      }
      return await response.json();
    } catch (error) {
      console.error('Error en obtener pago:', error);
      throw error;
    }
  }

  static async getPaymentsByClientId(clientId: number): Promise<Payment[]> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/payments/by-client/${clientId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Error al obtener pagos del cliente');
      }
      return await response.json();
    } catch (error) {
      console.error('Error en obtener pagos del cliente:', error);
      throw error;
    }
  }

  static async createPayment(payment: PaymentCreateDto): Promise<Payment> {
    try {
      console.log('Enviando pago:', JSON.stringify(payment));
      
      const response = await apiFetch(`${API_BASE_URL}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(payment),
      });
      
      console.log('Status response:', response.status);
      
      if (!response.ok) {
        let errorMessage = 'Error al crear pago';
        try {
          const errorText = await response.text();
          console.log('Error response body:', errorText);
          
          // Intentar parsear como JSON
          if (errorText.trim().startsWith('{')) {
            const error = JSON.parse(errorText);
            errorMessage = error.message || error.title || errorMessage;
          } else {
            // Es texto plano o HTML
            errorMessage = errorText || errorMessage;
          }
        } catch (e) {
          console.error('Error parsing error response:', e);
        }
        
        throw new Error(errorMessage);
      }
      return await response.json();
    } catch (error) {
      console.error('Error en crear pago:', error);
      throw error;
    }
  }

  static async updatePayment(paymentId: number, payment: PaymentUpdateDto): Promise<Payment> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/payments/${paymentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(payment),
      });
      if (!response.ok) {
        let error;
        try {
          error = await response.json();
          throw new Error(error.message || 'Error al actualizar pago');
        } catch (e) {
          const text = await response.text();
          throw new Error(text || 'Error al actualizar pago');
        }
      }
      
      // Intentar parsear la respuesta como JSON, si está vacía devolver el pago actualizado
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        if (text) {
          return JSON.parse(text);
        }
      }
      
      // Si no hay respuesta JSON válida, devolver el pago como se envió
      return payment as Payment;
    } catch (error) {
      console.error('Error en actualizar pago:', error);
      throw error;
    }
  }

  static async deletePayment(paymentId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/payments/${paymentId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Error al eliminar pago');
      }
    } catch (error) {
      console.error('Error en eliminar pago:', error);
      throw error;
    }
  }

  static async deactivatePayment(paymentId: number): Promise<void> {
    try {
      const response = await apiFetch(`${API_BASE_URL}/payments/${paymentId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Error al desactivar pago');
      }
    } catch (error) {
      console.error('Error en desactivar pago:', error);
      throw error;
    }
  }
}