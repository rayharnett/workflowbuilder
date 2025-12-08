/**
 * Next.js Middleware
 * 
 * This middleware runs on every request.
 * Note: Database initialization is handled in API routes instead
 * because middleware runs in Edge Runtime which doesn't support MongoDB.
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  // Just pass through - database initialization happens in API routes
  return NextResponse.next();
}

// Configure which routes the middleware runs on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
