import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/auth/register',
  '/forgot-password',
  '/reset-password',
  '/dashboard',
  '/services/clients',
];


const CLIENT_ALLOWED_ROUTES = [
  '/dashboard',
  '/profile',
  '/my-payments',
  '/appointment/create',
  '/appointment/list/client',
  '/services/clients',
  '/reviews/new',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;


  const isPublic = PUBLIC_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(r + '/'),
  );
  if (isPublic) return NextResponse.next();

  
  const role = request.cookies.get('user_role')?.value;


  if (!role) {
    return NextResponse.redirect(new URL('/login', request.url));
  }


  if (role === 'CLIENT') {
    const isAllowed = CLIENT_ALLOWED_ROUTES.some(
      (r) => pathname === r || pathname.startsWith(r + '/'),
    );

    if (!isAllowed) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|api/|.*\\..*).*)',
  ],
};
