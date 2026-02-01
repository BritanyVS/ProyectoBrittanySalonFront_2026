import { LoginRequest, LoginResponse } from '@/models/Auth';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api';

export class AuthService {
  static async login(data: LoginRequest): Promise<LoginResponse> {
    console.log(' Enviando credenciales:', data);

    const response = await fetch(`${API_URL}/Authentication/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    console.log('Status HTTP:', response.status);

    if (!response.ok) {
      const error = await response.text();
      console.error(' Error backend:', error);
      throw new Error(error || 'Credenciales inválidas');
    }

    const json = await response.json();
    console.log('Login correcto:', json);

    return json;
  }
}
