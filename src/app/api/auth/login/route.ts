import { NextRequest, NextResponse } from 'next/server';

// Permite certificados autofirmados en desarrollo local
// (el backend .NET usa HTTPS con cert autofirmado)
if (process.env.NODE_ENV !== 'production') {
  process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
}

// API_INTERNAL_URL solo es accesible server-side (no expuesta al navegador)
const BACKEND_URL =
  process.env.API_INTERNAL_URL || 'https://localhost:7227/api';

/**
 * POST /api/auth/login
 *
 * Proxy BFF: recibe { email, password }, llama al backend .NET,
 * guarda el refreshToken en una cookie httpOnly (invisible para JS)
 * y devuelve al cliente solo el accessToken + datos del usuario.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    console.log('[BFF /api/auth/login] Llamando a:', `${BACKEND_URL}/Authentication/login`);

    let backendRes: Response;
    try {
      backendRes = await fetch(`${BACKEND_URL}/Authentication/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (fetchErr) {
      console.error('[BFF /api/auth/login] No se pudo conectar al backend:', fetchErr);
      return NextResponse.json(
        { message: 'No se pudo conectar al servidor. Verifica que el backend esté corriendo.' },
        { status: 503 }
      );
    }

    console.log('[BFF /api/auth/login] Respuesta del backend:', backendRes.status);

    const text = await backendRes.text();
    console.log('[BFF /api/auth/login] Body del backend:', text);

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(text);
    } catch {
      console.error('[BFF /api/auth/login] Backend devolvió respuesta no JSON:', text);
      return NextResponse.json(
        { message: 'Respuesta inesperada del servidor' },
        { status: 502 }
      );
    }

    if (!backendRes.ok) {
      return NextResponse.json(
        { message: (data.message as string) || 'Credenciales inválidas', errors: data.errors },
        { status: backendRes.status }
      );
    }

    // Construir respuesta sin exponer el refreshToken al cliente JS
    const { refreshToken, refreshTokenExpirationDate, ...clientData } = data as {
      refreshToken: string;
      refreshTokenExpirationDate: string;
      [key: string]: unknown;
    };

    const response = NextResponse.json(clientData, { status: 200 });

    // Guardar refreshToken en cookie httpOnly
    response.cookies.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/auth',
      expires: new Date(refreshTokenExpirationDate),
    });

    return response;
  } catch (err) {
    console.error('[BFF /api/auth/login] Error inesperado:', err);
    return NextResponse.json(
      { message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
