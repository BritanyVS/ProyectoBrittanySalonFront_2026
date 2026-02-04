import { Client, CreateClientRequest, UpdateClientRequest, ClientResponse } from '../models/Client';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api';
const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5268';
export class ClientService {

    static async getAllClients(): Promise<Client[]> {
        try {
            const response = await fetch(`${API_BASE_URL}/clients`, {
                method: 'GET',
                headers: { 
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('token')}`,
                },
            });
            if (!response.ok) {
                throw new Error('Error al obtener clientes');
            }
            const result = await response.json();
            return Array.isArray(result)
                ? result.map((c: any) => ({
                    clientId: c.clientId ?? c.id,
                    name: c.name,
                    email: c.email,
                    phone: c.phone,
                    pendingBalance: c.pendingBalance,
                    isActive: c.isActive,
                    createdAt: c.createdAt,
                    imageUrl: c.imageUrl
                        ? `${BACKEND_URL}${c.imageUrl}`
                        : undefined,
                }))
                : [];
        } catch (error) {
            console.error('Error en obtener clientes:', error);
            throw error;
        }
    }


    static async getClientById(ClientId: number): Promise<Client> {
        try {
            const response = await fetch(`${API_BASE_URL}/clients/${ClientId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('token')}`,
                },
            });
            if (!response.ok) {
                throw new Error('Error al obtener cliente');
            }
            const result = await response.json();
            return {
                clientId: result.clientId ?? result.id,
                name: result.name,
                email: result.email,
                phone: result.phone,
                pendingBalance: result.pendingBalance,
                isActive: result.isActive,
                createdAt: result.createdAt,
                imageUrl: result.imageUrl ? `${BACKEND_URL}${result.imageUrl}` : undefined
            };
        } catch (error) {
            console.error('Error en obtener cliente:', error);
            throw error;
        }
    }

    static async createClient(client: CreateClientRequest, photoFile?: File): Promise<Client> {
        try {
            const formData = new FormData();
            Object.entries(client).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    formData.append(key, String(value));
                }
            });
            if (photoFile) {
                formData.append('image', photoFile);
            }
            const response = await fetch(`${API_BASE_URL}/clients`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('token')}`,
                },
                body: formData
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Error al crear cliente');
            }
            const result = await response.json();
            return result.data as Client;
        } catch (error) {
            console.error('Error en crear cliente:', error);
            throw error;

        }

    }
    static async updateClient(
        clientId: number,
        client: UpdateClientRequest,
        photoFile?: File
    ): Promise<Client> {
        try {
            const formData = new FormData();

            console.log('=== UPDATE CLIENT ===');
            console.log('Input client object:', client);
            console.log('Client keys:', Object.keys(client));

            // Agregar solo los campos específicos que sabemos que existen
            if (client.name !== undefined && client.name !== null && client.name !== '') {
                formData.append('name', String(client.name));
            }
            if (client.email !== undefined && client.email !== null && client.email !== '') {
                formData.append('email', String(client.email));
            }
            if (client.phone !== undefined && client.phone !== null && client.phone !== '') {
                formData.append('phone', String(client.phone));
            }
            if (client.isActive !== undefined && client.isActive !== null) {
                formData.append('isActive', String(client.isActive));
            }
            if (client.pendingBalance !== undefined && client.pendingBalance !== null) {
                formData.append('pendingBalance', String(client.pendingBalance));
            }
            if (client.newPassword && client.newPassword !== '') {
                console.log('Adding newPassword');
                formData.append('newPassword', String(client.newPassword));
            }

            if (client.currentPassword && client.currentPassword !== '') {
                console.log('Adding currentPassword');
                formData.append('currentPassword', String(client.currentPassword));
            }

            console.log('FormData entries:');
            for (let pair of formData.entries()) {
                console.log(`  ${pair[0]}: ${pair[1]}`);
            }

            if (photoFile) {
                formData.append('image', photoFile);
            }

            const response = await fetch(
                `${API_BASE_URL}/clients/${clientId}`,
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
                throw new Error(text || 'Error al actualizar cliente');
            }

            if (response.status === 204) {
                return {} as Client;
            }

            const text = await response.text();
            if (!text) {
                return {} as Client;
            }

            const result: ClientResponse = JSON.parse(text);
            return result.data ?? (result as any);
        } catch (error) {
            console.error('Error en updateClient:', error);
            throw error;
        }
    }
    static async deleteClient(clientId: number): Promise<void> {
        try {
            const response = await fetch(`${API_BASE_URL}/clients/${clientId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('token')}`,
                },
            });

            if (!response.ok) {
                throw new Error('Error al eliminar cliente');
            }
        } catch (error) {
            console.error('Error en deleteClient:', error);
            throw error;
        }
    }
    static async deactivateClient(clientId: number): Promise<Client> {
        try {
            const response = await fetch(
                `${API_BASE_URL}/clients/${clientId}/deactivate`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${localStorage.getItem('token')}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error('Error al desactivar cliente');
            }

            // Si la respuesta es 204 No Content o el cuerpo está vacío, retorna un objeto vacío
            if (response.status === 204) {
                return {} as Client;
            }
            const text = await response.text();
            if (!text) {
                return {} as Client;
            }
            const result: ClientResponse = JSON.parse(text);
            return result.data as Client;
        } catch (error) {
            console.error('Error en deactivateClient:', error);
            throw error;
        }
    }

    static async updateClientBalance(clientId: number, pendingBalance: number): Promise<void> {
        try {
            const response = await fetch(
                `${API_BASE_URL}/clients/${clientId}/balance`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${localStorage.getItem('token')}`,
                    },
                    body: JSON.stringify(pendingBalance),
                }
            );

            if (!response.ok) {
                const text = await response.text();
                throw new Error(text || 'Error al actualizar el saldo del cliente');
            }
        } catch (error) {
            console.error('Error en updateClientBalance:', error);
            throw error;
        }
    }
}

