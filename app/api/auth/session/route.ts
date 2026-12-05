import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth0BearerToken } from '@/lib/auth0Config';

export const dynamic = 'force-dynamic';

/**
 * Server-side Auth0 Bearer verification endpoint (mirrors vzrtc /userinfo check).
 * Verifies Authorization: Bearer <token> against accounts.vz.gay/userinfo.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const verified = await verifyAuth0BearerToken(authHeader);

  if (!verified) {
    return NextResponse.json(
      { authenticated: false, error: 'Unauthorized' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      sub: verified.sub,
      email: verified.email ?? null,
      name: verified.name ?? null,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
