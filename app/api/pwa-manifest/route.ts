import { NextRequest, NextResponse } from 'next/server';
import { resolvePortalBrandFromHeaders } from '@/lib/serviceBrand';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const portalQuery = req.nextUrl.searchParams.get('portal');
  const hostQuery = req.nextUrl.searchParams.get('host');
  const hostHeader =
    req.headers.get('x-vz-portal-host') ||
    req.headers.get('x-forwarded-host') ||
    req.headers.get('host');

  const brand = resolvePortalBrandFromHeaders({
    hostHeader,
    portalQuery,
    hostQuery,
  });

  const manifest = {
    name: `${brand.brandName} — ${brand.taglineId}`,
    short_name: brand.shortName,
    description: brand.seoDescription,
    start_url: `/?portal=${brand.service}`,
    display: 'standalone',
    background_color: '#FAFAFA',
    theme_color: brand.accentHex,
    lang: 'id-ID',
    categories: ['health', 'fitness', 'lifestyle', 'medical'],
    icons: [
      {
        src: brand.ogImagePath,
        sizes: '512x512',
        type: 'image/jpeg',
        purpose: 'any',
      },
    ],
  };

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
