import { NextRequest, NextResponse } from 'next/server';

if (process.env.NODE_ENV !== 'production') {
  process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
}

const BACKEND_URL =
  process.env.API_INTERNAL_URL || 'https://localhost:7227/api';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    let backendRes: Response;
    try {
      backendRes = await fetch(`${BACKEND_URL}/Authentication/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      return NextResponse.json(
        { message: 'No se pudo conectar al servidor.' },
        { status: 503 }
      );
    }

    const text = await backendRes.text();
    let data: Record<string, unknown> = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      return NextResponse.json({ message: 'Respuesta inesperada del servidor.' }, { status: 502 });
    }

    if (!backendRes.ok) {
      return NextResponse.json(
        { message: (data.message as string) || 'Codigo invalido o expirado.' },
        { status: backendRes.status }
      );
    }

    return NextResponse.json({ message: 'Contraseña actualizada correctamente.' }, { status: 200 });
  } catch {
    return NextResponse.json({ message: 'Error interno del servidor.' }, { status: 500 });
  }
}
