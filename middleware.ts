import { NextRequest, NextResponse } from 'next/server';
import { resolvePortalFromRequest } from '@/lib/hostRouter';

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.vz.gay",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://accounts.vz.gay https://*.auth0.com https://api.open-meteo.com https://air-quality-api.open-meteo.com",
  "frame-src 'self' https://accounts.vz.gay https://*.auth0.com",
  "base-uri 'self'",
  "form-action 'self' https://accounts.vz.gay",
].join('; ');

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

  // Edge HTTP Security Headers (CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy)
  response.headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=63072000; includeSubDomains; preload'
  );
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(self), payment=()'
  );

  // AI Crawler Discovery Link Headers
  const origin = `https://${resolved.host}`;
  response.headers.set(
    'Link',
    `<${origin}/llms.txt>; rel="alternate"; type="text/plain"; title="LLMs Index", <${origin}/llms-full.txt>; rel="alternate"; type="text/plain"; title="LLMs Full Documentation"`
  );

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images/).*)'],
};
