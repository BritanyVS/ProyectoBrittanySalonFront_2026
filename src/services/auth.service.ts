import {
  LoginRequest,
  BFFLoginResponse,
  BFFRefreshResponse,
  BackendErrorResponse,
} from '@/models/Auth';


export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

async function parseErrorMessage(response: Response): Promise<string> {
  const text = await response.text();
  try {
    const json: BackendErrorResponse = JSON.parse(text);
    if (json.errors && json.errors.length > 0) return json.errors.join(', ');
    return json.message || 'Error desconocido';
  } catch {
    return text || 'Error desconocido';
  }
}

export class AuthService {

  static async login(data: LoginRequest): Promise<BFFLoginResponse> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const message = await parseErrorMessage(response);
      throw new AuthError(message, response.status);
    }

    return response.json();
  }

  
  static async refreshToken(): Promise<BFFRefreshResponse> {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
    });

    if (!response.ok) {
      const message = await parseErrorMessage(response);
      throw new AuthError(message, response.status);
    }

    return response.json();
  }

  static async logout(accessToken: string | null): Promise<void> {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
  }

  static async sendResetCode(email: string): Promise<void> {
    const response = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const message = await parseErrorMessage(response);
      throw new AuthError(message, response.status);
    }
  }

  static async resetPassword(email: string, code: string, newPassword: string): Promise<void> {
    const response = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, newPassword }),
    });

    if (!response.ok) {
      const message = await parseErrorMessage(response);
      throw new AuthError(message, response.status);
    }
  }
}
