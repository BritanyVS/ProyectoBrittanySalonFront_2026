import { NextRequest, NextResponse } from 'next/server';

// API_INTERNAL_URL solo es accesible server-side (no expuesta al navegador)
const BACKEND_URL =
  process.env.API_INTERNAL_URL || 'http://localhost:5268/api';

/**
 * POST /api/auth/logout
 *
 * Lee el refreshToken de la cookie httpOnly, lo revoca en el backend
 * y elimina la cookie del navegador.
 */
export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get('refresh_token')?.value;
  const accessToken = req.headers.get('Authorization');

  if (refreshToken) {
    try {
      await fetch(`${BACKEND_URL}/Authentication/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: accessToken } : {}),
        },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Continuar aunque falle la revocación remota
    }
  }

  const response = NextResponse.json({ message: 'Sesión cerrada' }, { status: 200 });
  response.cookies.delete('refresh_token');
  return response;
}
