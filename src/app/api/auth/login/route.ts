import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5268/api';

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

    const backendRes = await fetch(`${BACKEND_URL}/Authentication/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await backendRes.json();

    if (!backendRes.ok) {
      return NextResponse.json(
        { message: data.message || 'Credenciales inválidas', errors: data.errors },
        { status: backendRes.status }
      );
    }

    // Construir respuesta sin exponer el refreshToken al cliente JS
    const { refreshToken, refreshTokenExpirationDate, ...clientData } = data;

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
  } catch {
    return NextResponse.json(
      { message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
