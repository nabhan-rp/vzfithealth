import { NextRequest, NextResponse } from 'next/server';
import { resolvePortalFromRequest } from '@/lib/hostRouter';
import { buildLlmsFullTxt } from '@/lib/serviceBrand';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const resolved = resolvePortalFromRequest({
    hostHeader:
      req.headers.get('x-vz-portal-host') ||
      req.headers.get('x-forwarded-host') ||
      req.headers.get('host'),
    portalQuery: req.nextUrl.searchParams.get('portal'),
    hostQuery: req.nextUrl.searchParams.get('host'),
  });

  return new NextResponse(buildLlmsFullTxt(resolved.host), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Robots-Tag': 'all',
    },
  });
}
