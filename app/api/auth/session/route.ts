import { NextRequest, NextResponse } from 'next/server';
import {
  checkApiRateLimit,
  purgeServerTokenCache,
  validateApiRequestSecurity,
  verifyAuth0BearerToken,
  VZ_CLIENT_HEADER_NAME,
} from '@/lib/auth0Config';
import { resolvePortalFromRequest } from '@/lib/hostRouter';

export const dynamic = 'force-dynamic';

function extractClientIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  );
}

/**
 * Server-side Auth0 Bearer verification endpoint with RS256 JWKS signature check,
 * /userinfo fallback, per-IP rate limiting, and CSRF/Origin protection.
 */
export async function GET(req: NextRequest) {
  const clientIp = extractClientIp(req);
  const rate = checkApiRateLimit(`session_get:${clientIp}`, 45, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { authenticated: false, error: 'Too many session verification requests' },
      {
        status: 429,
        headers: {
          'Cache-Control': 'no-store',
          'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)),
        },
      }
    );
  }

  const security = validateApiRequestSecurity({
    method: 'GET',
    originHeader: req.headers.get('origin'),
    hostHeader: req.headers.get('x-forwarded-host') || req.headers.get('host'),
    requestedWithHeader: req.headers.get(VZ_CLIENT_HEADER_NAME),
    requireCustomHeader: false,
  });

  if (!security.ok) {
    return NextResponse.json(
      { authenticated: false, error: security.reason || 'Forbidden request origin' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const authHeader = req.headers.get('authorization');
  const verified = await verifyAuth0BearerToken(authHeader);

  if (!verified) {
    return NextResponse.json(
      { authenticated: false, error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const portalTarget = resolvePortalFromRequest({
    hostHeader: req.headers.get('x-vz-portal-host') || req.headers.get('host'),
  });

  return NextResponse.json(
    {
      authenticated: true,
      sub: verified.sub,
      email: verified.email ?? null,
      name: verified.name ?? null,
      verificationMethod: verified.verificationMethod,
      portal: portalTarget.service,
      host: portalTarget.host,
      issuedAt: verified.issuedAt ?? null,
      expiresAt: verified.expiresAt,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}

/**
 * Purges the SHA-256 hashed bearer token entry from the server-side verification cache on sign-out.
 */
export async function DELETE(req: NextRequest) {
  const clientIp = extractClientIp(req);
  const rate = checkApiRateLimit(`session_del:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { purged: false, error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const security = validateApiRequestSecurity({
    method: 'DELETE',
    originHeader: req.headers.get('origin'),
    hostHeader: req.headers.get('x-forwarded-host') || req.headers.get('host'),
    requestedWithHeader: req.headers.get(VZ_CLIENT_HEADER_NAME),
    requireCustomHeader: true,
  });

  if (!security.ok) {
    return NextResponse.json(
      { purged: false, error: security.reason || 'Forbidden' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const purged = await purgeServerTokenCache(req.headers.get('authorization'));
  return NextResponse.json(
    { purged },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
