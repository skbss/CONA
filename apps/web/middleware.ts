import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import crypto from 'crypto';

export function middleware(request: NextRequest) {
  const nonce = crypto.randomBytes(16).toString('base64');
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: https://images.unsplash.com https://img.spoonacular.com`,
    `connect-src 'self' ${process.env['NEXT_PUBLIC_API_URL'] ?? 'https://api.cona.app'}`,
    `font-src 'self'`,
    `object-src 'none'`,
    `frame-ancestors 'none'`,
    `upgrade-insecure-requests`,
  ].join('; ');

  const response = NextResponse.next();
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('x-nonce', nonce);

  // Auth guard: redirect unauthenticated users away from /app/* routes
  const session = request.cookies.get('cona_session');
  const pathname = request.nextUrl.pathname;

  const isAppRoute = pathname.startsWith('/app');
  if (isAppRoute && !session) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect logged-in users away from auth pages
  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/onboarding');
  if (isAuthRoute && session && !pathname.startsWith('/onboarding')) {
    return NextResponse.redirect(new URL('/app/analyze', request.url));
  }

  return response;
}

export const config = {
  matcher: [
    '/app/:path*',
    '/api/:path*',
    '/login',
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)',
  ],
};
