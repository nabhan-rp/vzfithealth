import { NextRequest, NextResponse } from 'next/server';
import { resolvePortalFromRequest } from '@/lib/hostRouter';

export function middleware(req: NextRequest) {
  const incomingHost =
    req.headers.get('x-vz-portal-host') ||
    req.headers.get('x-forwarded-host') ||
    req.headers.get('host');

  const resolved = resolvePortalFromRequest({
    hostHeader: incomingHost,
    portalQuery: req.nextUrl.searchParams.get('portal'),
    hostQuery: req.nextUrl.searchParams.get('host'),
    pathname: req.nextUrl.pathname,
  });

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-vz-portal-host', resolved.host);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set('x-vz-portal', resolved.service);
  response.headers.set('x-vz-canonical-host', resolved.host);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/).*)'],
};
