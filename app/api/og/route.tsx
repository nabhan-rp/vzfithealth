import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { CURRENT_DEV_VERSION } from '@/lib/changelogData';
import { resolvePortalFromRequest } from '@/lib/hostRouter';
import { getPageSeoEntry, type SeoPageKey } from '@/lib/serviceBrand';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const host = req.headers.get('x-vz-portal-host') || req.headers.get('host');
  const resolved = resolvePortalFromRequest({
    hostHeader: host,
    portalQuery: req.nextUrl.searchParams.get('portal'),
    hostQuery: req.nextUrl.searchParams.get('host'),
    pathname: req.nextUrl.pathname,
  });

  const pageParam = (req.nextUrl.searchParams.get('page') || 'overview') as SeoPageKey;
  const pageSeo = getPageSeoEntry(resolved.service, pageParam);

  const isFit = resolved.service === 'fit';
  const accentColor = isFit ? '#10B981' : '#0284C7';
  const accentLight = isFit ? '#34D399' : '#38BDF8';
  const bgTop = isFit ? '#071510' : '#071320';
  const bgBottom = isFit ? '#0D261D' : '#0C2338';
  const domainText = isFit ? 'fit.vz.gay' : 'health.vz.gay';
  const brandName = isFit ? 'VZ Fit' : 'VZ Health';
  const badgeLabel = isFit
    ? 'KEBUGARAN · IMT KEMENKES · STOPWATCH MILIDETIK'
    : 'KESEHATAN FISIK & MENTAL · PHQ-9 & GAD-7 · RSS RESMI';

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          background: `linear-gradient(135deg, ${bgTop} 0%, ${bgBottom} 60%, #050911 100%)`,
          color: '#F8FAFC',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        {/* Top Header Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {/* VZ Monogram Badge */}
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '18px',
                background: '#0A141E',
                border: `2px solid ${accentLight}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '32px',
                fontWeight: 800,
                letterSpacing: '-1px',
              }}
            >
              <span style={{ color: '#FFFFFF' }}>V</span>
              <span style={{ color: accentLight }}>Z</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span
                style={{
                  fontSize: '30px',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  letterSpacing: '-0.5px',
                }}
              >
                {brandName} · {domainText}
              </span>
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 600,
                  color: accentLight,
                  letterSpacing: '1.5px',
                }}
              >
                {badgeLabel}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 18px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              fontSize: '18px',
              fontWeight: 600,
              color: '#CBD5E1',
            }}
          >
            {CURRENT_DEV_VERSION} · vz.gay
          </div>
        </div>

        {/* Center Title & Description */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            maxWidth: '1040px',
          }}
        >
          <div
            style={{
              fontSize: '52px',
              fontWeight: 800,
              lineHeight: 1.14,
              letterSpacing: '-1px',
              color: '#FFFFFF',
            }}
          >
            {pageSeo.ogHeadline}
          </div>
          <div
            style={{
              fontSize: '24px',
              fontWeight: 400,
              lineHeight: 1.45,
              color: '#CBD5E1',
              maxWidth: '960px',
            }}
          >
            {pageSeo.description}
          </div>
        </div>

        {/* Footer Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            paddingTop: '24px',
            borderTop: '1px solid rgba(255, 255, 255, 0.14)',
            fontSize: '18px',
            color: '#94A3B8',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <span style={{ color: accentLight, fontWeight: 700 }}>
              https://{domainText}
              {pageSeo.path === '/' ? '' : pageSeo.path}
            </span>
            <span>·</span>
            <span>Brankas Terenkripsi AES-256-GCM</span>
            <span>·</span>
            <span>SSO Ekosistem vz.gay</span>
          </div>
          <div style={{ fontWeight: 600, color: '#E2E8F0' }}>
            PT Galeri Langkah Bahagia Yuwana (galbay)
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      },
    }
  );
}
