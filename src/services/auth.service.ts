import {
  LoginRequest,
  BFFLoginResponse,
  BFFRefreshResponse,
  BackendErrorResponse,
} from '@/models/Auth';

/**
 * Error de autenticación con código HTTP para que las pantallas puedan
 * mostrar mensajes específicos según el tipo de fallo.
 */
export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

/** Extrae el mensaje de error (soporta JSON { message, errors[] } y texto plano) */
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
  /**
   * POST /api/auth/login  (BFF)
   * El refreshToken queda en cookie httpOnly — el cliente solo recibe
   * el accessToken y los datos del usuario.
   */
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

  /**
   * POST /api/auth/refresh  (BFF)
   * El BFF lee la cookie httpOnly y devuelve un nuevo accessToken.
   * No requiere parámetros — la cookie viaja automáticamente.
   */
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

  /**
   * POST /api/auth/logout  (BFF)
   * El BFF revoca el refreshToken en el backend y borra la cookie.
   */
  static async logout(accessToken: string | null): Promise<void> {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });
    // No lanzamos error — el cliente limpia estado de todas formas
  }

  /**
   * POST /api/auth/forgot-password  (BFF)
   * Verifica que el correo exista en la base de datos y envia un codigo de recuperacion.
   * Lanza AuthError si el correo no esta registrado.
   */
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

  /**
   * POST /api/auth/reset-password  (BFF)
   * Valida el codigo recibido por correo y actualiza la contrasena del usuario.
   * Lanza AuthError si el codigo es invalido o ha expirado.
   */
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
