import { NextResponse } from 'next/server';
import { CURRENT_DEV_VERSION } from '@/lib/changelogData';

export async function GET() {
  const body = `/* TEAM & ORGANIZATION */
Operator: PT Galeri Langkah Bahagia Yuwana (galbay)
Ecosystem: vz.gay (https://vz.gay)
Companion App: VZ Green (https://green.vz.gay)
Subdomains: https://fit.vz.gay (VZ Fit) & https://health.vz.gay (VZ Health)

/* SITE & ARCHITECTURE */
Version: ${CURRENT_DEV_VERSION}
Changelog: https://fit.vz.gay/changelog | https://health.vz.gay/changelog
Framework: Next.js 15 App Router (2-in-1 Multi-Host Monorepo)
Runtime: Cloudflare Workers (@opennextjs/cloudflare)
Databases: Dual Isolated Cloudflare D1 (vz_fit_db & vz_health_db) + Workers KV (FIT_HEALTH_CACHE_KV)
Authentication: Auth0 Universal Login (accounts.vz.gay) with RS256 JWKS Verification & Per-Subdomain Isolation
AI Indexing: /llms.txt, /llms-full.txt, /llvm.txt, /llvm-full.txt, /sitemap.xml, /robots.txt
Language: Bahasa Indonesia (id-ID) & English (en-US)
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
