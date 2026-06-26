import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { stripVendorBasePath, vendorPath } from '@/lib/publicPath';

/**
 * Public routes that don't require authentication
 */
const PUBLIC_ROUTES = [
  '/login',
  '/signup',
  '/verify-otp',
  '/forgot-password',
  '/reset-password',
] as const;

/**
 * Routes that authenticated users should be redirected away from
 */
const AUTH_ROUTES = ['/login', '/signup'] as const;

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) => pathname.startsWith(route));
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname === route);
}

function isStaticFile(pathname: string): boolean {
  const staticExtensions = [
    '.png',
    '.jpg',
    '.jpeg',
    '.gif',
    '.svg',
    '.ico',
    '.webp',
    '.css',
    '.js',
    '.json',
    '.xml',
    '.pdf',
    '.doc',
    '.docx',
    '.xls',
    '.xlsx',
    '.csv',
    '.txt',
    '.woff',
    '.woff2',
    '.ttf',
    '.eot',
  ];

  return staticExtensions.some((ext) => pathname.toLowerCase().endsWith(ext));
}

function redirectTo(request: NextRequest, rel: string): NextResponse {
  return NextResponse.redirect(new URL(vendorPath(rel), request.url));
}

export function middleware(request: NextRequest) {
  const pathname = stripVendorBasePath(request.nextUrl.pathname);
  const token = request.cookies.get('accessToken');

  if (isStaticFile(pathname)) {
    return NextResponse.next();
  }

  if (pathname === '/') {
    if (token) {
      return redirectTo(request, '/dashboard');
    }
    return redirectTo(request, '/login');
  }

  if (isPublicRoute(pathname)) {
    if (token && isAuthRoute(pathname)) {
      return redirectTo(request, '/dashboard');
    }
    return NextResponse.next();
  }

  if (!token) {
    const loginUrl = new URL(vendorPath('/login'), request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|_next/webpack-hmr|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
};
