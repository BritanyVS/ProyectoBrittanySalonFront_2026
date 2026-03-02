import { NextRequest, NextResponse } from 'next/server';

if (process.env.NODE_ENV !== 'production') {
  process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
}

const BACKEND_URL =
  process.env.API_INTERNAL_URL || 'https://localhost:7227/api';

/**
 * POST /api/auth/refresh
 *
 * Lee el refreshToken desde la cookie httpOnly,
 * llama al backend para obtener nuevos tokens,
 * renueva la cookie y devuelve el nuevo accessToken al cliente.
 */
export async function POST(req: NextRequest) {
  try {
    const refreshToken = req.cookies.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json(
        { message: 'No hay sesión activa' },
        { status: 401 }
      );
    }

    const backendRes = await fetch(`${BACKEND_URL}/Authentication/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    const data = await backendRes.json();

    if (!backendRes.ok) {
      const errorResponse = NextResponse.json(
        { message: data.message || 'Sesión expirada' },
        { status: 401 }
      );
      errorResponse.cookies.delete('refresh_token');
      return errorResponse;
    }

    const { refreshToken: newRefreshToken, refreshTokenExpirationDate, ...clientData } = data;

    const response = NextResponse.json(clientData, { status: 200 });

    response.cookies.set('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/api/auth',
      expires: new Date(refreshTokenExpirationDate),
    });

    const role = (clientData as { role?: string }).role ?? '';
    response.cookies.set('user_role', role, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      expires: new Date(refreshTokenExpirationDate),
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
