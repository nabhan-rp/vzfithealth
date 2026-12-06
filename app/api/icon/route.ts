import { NextRequest, NextResponse } from 'next/server';
import { resolvePortalFromRequest } from '@/lib/hostRouter';
import type { PortalService } from '@/lib/types';

function buildPortalIconSvg(portal: PortalService): string {
  if (portal === 'health') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="vzHealthBg" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#081523"/>
      <stop offset="0.55" stop-color="#0C2136"/>
      <stop offset="1" stop-color="#060F1A"/>
    </linearGradient>
    <linearGradient id="vzHealthAccent" x1="12" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#38BDF8"/>
      <stop offset="1" stop-color="#0284C7"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="15" fill="url(#vzHealthBg)"/>
  <rect x="2.25" y="2.25" width="59.5" height="59.5" rx="12.75" stroke="url(#vzHealthAccent)" stroke-width="1.5" stroke-opacity="0.38"/>
  <path d="M11.5 21H17.6L23.5 38.2L29.4 21H35.2L26.2 46H20.8L11.5 21Z" fill="#F8FAFC"/>
  <path d="M34.5 29.5H50.5L35 45.5H51.5" stroke="url(#vzHealthAccent)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M44.5 11.5V20.5M40 16H49" stroke="#38BDF8" stroke-width="2.6" stroke-linecap="round"/>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="vzFitBg" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#0A1813"/>
      <stop offset="0.55" stop-color="#0F241C"/>
      <stop offset="1" stop-color="#07110D"/>
    </linearGradient>
    <linearGradient id="vzFitAccent" x1="12" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#34D399"/>
      <stop offset="1" stop-color="#10B981"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="15" fill="url(#vzFitBg)"/>
  <rect x="2.25" y="2.25" width="59.5" height="59.5" rx="12.75" stroke="url(#vzFitAccent)" stroke-width="1.5" stroke-opacity="0.38"/>
  <path d="M11.5 21H17.6L23.5 38.2L29.4 21H35.2L26.2 46H20.8L11.5 21Z" fill="#F8FAFC"/>
  <path d="M34.5 29.5H50.5L35 45.5H51.5" stroke="url(#vzFitAccent)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M36 16.5H41L43.2 12.2L46.4 20.8L48.8 16.5H52.5" stroke="#34D399" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

export async function GET(req: NextRequest) {
  const host = req.headers.get('x-vz-portal-host') || req.headers.get('host');
  const resolved = resolvePortalFromRequest({
    hostHeader: host,
    portalQuery: req.nextUrl.searchParams.get('portal'),
    hostQuery: req.nextUrl.searchParams.get('host'),
    pathname: req.nextUrl.pathname,
  });

  const svg = buildPortalIconSvg(resolved.service);

  return new NextResponse(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
