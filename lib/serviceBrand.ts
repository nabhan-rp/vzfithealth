import type { Metadata } from 'next';
import { CURRENT_DEV_VERSION } from './changelogData';
import { FIT_HOST, HEALTH_HOST, resolvePortalFromRequest } from './hostRouter';
import type { PortalHost, PortalService } from './types';

export type SeoPageKey =
  | 'overview'
  | 'bmi'
  | 'workouts'
  | 'connectors'
  | 'community'
  | 'feeds'
  | 'recovery'
  | 'checkin'
  | 'directory'
  | 'changelog';

export interface PageSeoEntry {
  key: SeoPageKey;
  portal: PortalService;
  path: string;
  title: string;
  ogHeadline: string;
  description: string;
  keywords: string[];
}

export interface PortalBrandMeta {
  host: PortalHost;
  service: PortalService;
  brandName: string;
  shortName: string;
  taglineId: string;
  taglineEn: string;
  pageTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  alternateHost: PortalHost;
  alternateName: string;
  accentHex: string;
  themeColorDark: string;
  ogImagePath: string;
  ogImageAlt: string;
  schemaCategory: string;
  keywords: string[];
}

export const PORTAL_BRANDS: Record<PortalHost, PortalBrandMeta> = {
  'fit.vz.gay': {
    host: FIT_HOST,
    service: 'fit',
    brandName: 'VZ Fit',
    shortName: 'VZ Fit',
    taglineId: 'Pelacak BMI/IMT, Workout Harian & Hub Olahraga Terpadu',
    taglineEn: 'BMI/IMT Tracker, Daily Workouts & Unified Fitness Hub',
    pageTitle: 'VZ Fit — Pelacak BMI/IMT & Hub Olahraga | fit.vz.gay',
    seoDescription:
      'Pantau BMI/IMT standar Kemenkes Asia-Pasifik & WHO, catat workout harian dengan stopwatch milidetik & GPX, kesiapan udara Open-Meteo, serta komunitas olahraga di fit.vz.gay.',
    canonicalUrl: 'https://fit.vz.gay/',
    alternateHost: HEALTH_HOST,
    alternateName: 'VZ Health',
    accentHex: '#059669',
    themeColorDark: '#0B1220',
    ogImagePath: '/api/og?portal=fit&page=overview',
    ogImageAlt: 'VZ Fit — Pelacak BMI/IMT, Workout Harian & Hub Olahraga Terpadu (fit.vz.gay)',
    schemaCategory: 'HealthApplication',
    keywords: [
      'VZ Fit',
      'fit.vz.gay',
      'kalkulator BMI',
      'IMT Kemenkes',
      'pelacak workout harian',
      'stopwatch olahraga milidetik',
      'impor GPX lari',
      'kesiapan olahraga AQI',
      'vz.gay',
    ],
  },
  'health.vz.gay': {
    host: HEALTH_HOST,
    service: 'health',
    brandName: 'VZ Health',
    shortName: 'VZ Health',
    taglineId: 'Portal Berita RSS Kesehatan Resmi & Linimasa Dukungan Pemulihan',
    taglineEn: 'Official Health RSS Aggregator & Recovery Support Timeline',
    pageTitle: 'VZ Health — Portal RSS Kesehatan & Pemulihan | health.vz.gay',
    seoDescription:
      'Agregasi berita RSS kesehatan resmi dari Kemenkes RI, WHO, NIH MedlinePlus, dan CDC dipadukan dengan linimasa komunitas dukungan pemulihan publik serta check-in harian di health.vz.gay.',
    canonicalUrl: 'https://health.vz.gay/',
    alternateHost: FIT_HOST,
    alternateName: 'VZ Fit',
    accentHex: '#0284C7',
    themeColorDark: '#0B1220',
    ogImagePath: '/api/og?portal=health&page=overview',
    ogImageAlt: 'VZ Health — Portal Berita RSS Kesehatan Resmi & Linimasa Pemulihan (health.vz.gay)',
    schemaCategory: 'HealthApplication',
    keywords: [
      'VZ Health',
      'health.vz.gay',
      'RSS Kemenkes RI',
      'berita kesehatan resmi WHO',
      'komunitas pemulihan',
      'dukungan kesehatan mental',
      'check-in kebugaran',
      'vz.gay',
    ],
  },
};

const PAGE_SEO_CATALOG: Record<string, PageSeoEntry> = {
  'fit:overview': {
    key: 'overview',
    portal: 'fit',
    path: '/',
    title: 'VZ Fit — Pelacak BMI/IMT & Hub Olahraga | fit.vz.gay',
    ogHeadline: 'Pelacak BMI/IMT Kemenkes, Stopwatch Milidetik & Hub Olahraga Terpadu',
    description:
      'Pantau BMI/IMT standar Kemenkes Asia-Pasifik & WHO, catat workout harian dengan stopwatch milidetik, rute GPX, dan komunitas olahraga di fit.vz.gay.',
    keywords: PORTAL_BRANDS[FIT_HOST].keywords,
  },
  'fit:bmi': {
    key: 'bmi',
    portal: 'fit',
    path: '/bmi',
    title: 'Kalkulator BMI / IMT Kemenkes & WHO | VZ Fit (fit.vz.gay)',
    ogHeadline: 'Kalkulator BMI / IMT Asia-Pasifik Kemenkes RI, BMR & Target Hidrasi',
    description:
      'Hitung Indeks Massa Tubuh (IMT) standar Kemenkes Asia-Pasifik & WHO, BMR, TDEE, dan target hidrasi harian dengan simpan lokal IndexedDB & SSO Auth0.',
    keywords: ['kalkulator BMI', 'IMT Kemenkes Asia-Pasifik', 'BMR TDEE', 'fit.vz.gay', 'VZ Fit'],
  },
  'fit:workouts': {
    key: 'workouts',
    portal: 'fit',
    path: '/workouts',
    title: 'Log Workout & Stopwatch Milidetik | VZ Fit (fit.vz.gay)',
    ogHeadline: 'Log Workout Kalori MET & Stopwatch Olahraga Presisi Milidetik',
    description:
      'Catat sesi lari, sepeda, latihan beban, HIIT, dan renang dengan kalkulator kalori MET akurat serta stopwatch interval presisi milidetik di fit.vz.gay.',
    keywords: ['stopwatch milidetik', 'log workout harian', 'kalkulator kalori MET', 'fit.vz.gay'],
  },
  'fit:connectors': {
    key: 'connectors',
    portal: 'fit',
    path: '/connectors',
    title: 'Konektor Wearable, GPX & Nutrisi | VZ Fit (fit.vz.gay)',
    ogHeadline: 'Konektor Strava/Garmin, Parser Rute GPX Haversine & Nutrisi Nusantara',
    description:
      'Hubungkan perangkat wearable, analisis file rute .gpx dengan rumus jarak Haversine, dan hitung makronutrisi serta jejak karbon pangan di fit.vz.gay.',
    keywords: ['impor GPX lari', 'konektor Strava Garmin', 'kalori makanan Nusantara', 'fit.vz.gay'],
  },
  'fit:community': {
    key: 'community',
    portal: 'fit',
    path: '/community',
    title: 'Linimasa Komunitas Olahraga Publik | VZ Fit (fit.vz.gay)',
    ogHeadline: 'Linimasa Komunitas Olahraga Terbuka VZ Fit',
    description:
      'Bagikan catatan pace lari, progres penurunan IMT, rute bersepeda, serta beri apresiasi dan balasan kronologis bersama komunitas olahraga fit.vz.gay.',
    keywords: ['komunitas lari Indonesia', 'linimasa olahraga', 'fit.vz.gay', 'VZ Fit'],
  },
  'health:overview': {
    key: 'overview',
    portal: 'health',
    path: '/',
    title: 'VZ Health — Portal RSS Kesehatan & Pemulihan | health.vz.gay',
    ogHeadline: 'Agregator Berita RSS Kesehatan Resmi & Linimasa Dukungan Pemulihan',
    description:
      'Agregasi berita RSS kesehatan resmi dari Kemenkes RI, WHO, NIH, dan CDC dipadukan dengan linimasa komunitas pemulihan publik di health.vz.gay.',
    keywords: PORTAL_BRANDS[HEALTH_HOST].keywords,
  },
  'health:feeds': {
    key: 'feeds',
    portal: 'health',
    path: '/feeds',
    title: 'Berita RSS Kesehatan Resmi Kemenkes & WHO | VZ Health',
    ogHeadline: 'Umpan Berita RSS Kesehatan Resmi Kemenkes RI, WHO, NIH & CDC',
    description:
      'Baca buletin kesehatan masyarakat terverifikasi langsung dari Kementerian Kesehatan RI (Sehat Negeriku), Antara, WHO, NIH, dan CDC di health.vz.gay.',
    keywords: ['RSS Kemenkes RI', 'berita kesehatan WHO', 'Sehat Negeriku', 'health.vz.gay'],
  },
  'health:recovery': {
    key: 'recovery',
    portal: 'health',
    path: '/recovery',
    title: 'Linimasa Komunitas Dukungan Pemulihan | VZ Health',
    ogHeadline: 'Linimasa Dukungan Pemulihan & Kesehatan Mental Terbuka',
    description:
      'Ruang aman kronologis untuk berbagi progres rehabilitasi cedera, pemulihan pasca-sakit, dan kesehatan mental dengan opsi kirim anonim di health.vz.gay.',
    keywords: ['komunitas pemulihan', 'dukungan kesehatan mental', 'rehabilitasi cedera', 'health.vz.gay'],
  },
  'health:checkin': {
    key: 'checkin',
    portal: 'health',
    path: '/checkin',
    title: 'Check-in Harian Tidur, Hidrasi & Pemulihan | VZ Health',
    ogHeadline: 'Jurnal Check-in Harian Tidur, Hidrasi, Denyut Nadi & Kebiasaan Pulih',
    description:
      'Pantau jam tidur, asupan air, denyut jantung istirahat (RHR), suasana hati, tingkat stres, dan kebiasaan pemulihan harian secara konsisten di health.vz.gay.',
    keywords: ['jurnal kesehatan harian', 'pelacak tidur hidrasi', 'check-in pemulihan', 'health.vz.gay'],
  },
  'health:directory': {
    key: 'directory',
    portal: 'health',
    path: '/directory',
    title: 'Direktori Kontak Darurat & Layanan Kesehatan | VZ Health',
    ogHeadline: 'Direktori Layanan Darurat Medis 119, Konseling Kemenkes & BPJS 165',
    description:
      'Akses cepat nomor darurat medis PSC 119 Kemenkes RI, 112 Nasional, konseling kesehatan jiwa Healing119, dan BPJS Kesehatan Care Center 165 di health.vz.gay.',
    keywords: ['PSC 119 Kemenkes', 'nomor darurat kesehatan', 'Healing 119', 'BPJS 165', 'health.vz.gay'],
  },
  'fit:changelog': {
    key: 'changelog',
    portal: 'fit',
    path: '/changelog',
    title: `Changelog Pengembangan (${CURRENT_DEV_VERSION}) | VZ Fit & Health`,
    ogHeadline: `Riwayat Rilis & Changelog Pengembangan (${CURRENT_DEV_VERSION})`,
    description:
      'Catatan rilis teknis dan riwayat versi pengembangan (v0.1.0-dev s.d. v0.4.0-dev) monorepo 2-in-1 VZ Fit (fit.vz.gay) & VZ Health di Cloudflare Workers.',
    keywords: ['changelog VZ Fit', 'changelog VZ Health', CURRENT_DEV_VERSION, 'fit.vz.gay', 'health.vz.gay'],
  },
  'health:changelog': {
    key: 'changelog',
    portal: 'health',
    path: '/changelog',
    title: `Changelog Pengembangan (${CURRENT_DEV_VERSION}) | VZ Health & Fit`,
    ogHeadline: `Riwayat Rilis & Changelog Pengembangan (${CURRENT_DEV_VERSION})`,
    description:
      'Catatan rilis teknis dan riwayat versi pengembangan (v0.1.0-dev s.d. v0.4.0-dev) monorepo 2-in-1 VZ Health (health.vz.gay) & VZ Fit di Cloudflare Workers.',
    keywords: ['changelog VZ Health', 'changelog VZ Fit', CURRENT_DEV_VERSION, 'health.vz.gay', 'fit.vz.gay'],
  },
};

export function getPageSeoEntry(portal: PortalService, pageKey: SeoPageKey): PageSeoEntry {
  return (
    PAGE_SEO_CATALOG[`${portal}:${pageKey}`] ||
    PAGE_SEO_CATALOG[`${portal}:overview`] ||
    PAGE_SEO_CATALOG['fit:overview']
  );
}

export function buildPageMetadata(portal: PortalService, pageKey: SeoPageKey): Metadata {
  const brand = getPortalBrandMeta(portal);
  const entry = getPageSeoEntry(portal, pageKey);
  const origin = `https://${brand.host}`;
  const canonicalUrl = entry.path === '/' ? `${origin}/` : `${origin}${entry.path}`;
  const ogImageUrl = `${origin}/api/og?portal=${portal}&page=${pageKey}`;
  const faviconPath = portal === 'health' ? '/favicon-health.svg' : '/favicon-fit.svg';

  return {
    metadataBase: new URL(origin),
    title: entry.title,
    description: entry.description,
    applicationName: brand.brandName,
    keywords: entry.keywords,
    manifest: `/api/pwa-manifest?portal=${brand.service}`,
    icons: {
      icon: [
        { url: faviconPath, type: 'image/svg+xml' },
        { url: `/api/icon?portal=${brand.service}`, type: 'image/svg+xml' },
      ],
      shortcut: [faviconPath],
      apple: [{ url: `/api/icon?portal=${brand.service}` }],
    },
    alternates: {
      canonical: canonicalUrl,
      types: {
        'text/plain': [
          { url: `${origin}/llms.txt`, title: `${brand.brandName} AI Crawler Guide (llms.txt)` },
          {
            url: `${origin}/llms-full.txt`,
            title: `${brand.brandName} Full AI Reference (llms-full.txt)`,
          },
          { url: `${origin}/llvm.txt`, title: `${brand.brandName} AI Alias Guide (llvm.txt)` },
          {
            url: `${origin}/llvm-full.txt`,
            title: `${brand.brandName} Full AI Alias Reference (llvm-full.txt)`,
          },
        ],
      },
    },
    openGraph: {
      type: 'website',
      locale: 'id_ID',
      alternateLocale: ['en_US'],
      url: canonicalUrl,
      siteName: `${brand.brandName} (${brand.host})`,
      title: entry.title,
      description: entry.description,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: 'image/png',
          alt: `${brand.brandName} — ${entry.ogHeadline}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: entry.title,
      description: entry.description,
      images: [ogImageUrl],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export function getPortalBrandMeta(hostOrService: PortalHost | PortalService): PortalBrandMeta {
  if (hostOrService === 'health' || hostOrService === HEALTH_HOST) {
    return PORTAL_BRANDS[HEALTH_HOST];
  }
  return PORTAL_BRANDS[FIT_HOST];
}

export function resolvePortalBrandFromHeaders(input: {
  hostHeader?: string | null;
  portalQuery?: string | null;
  hostQuery?: string | null;
  pathname?: string | null;
}): PortalBrandMeta {
  const resolved = resolvePortalFromRequest(input);
  return PORTAL_BRANDS[resolved.host];
}

export function buildPortalJsonLd(
  meta: PortalBrandMeta,
  pageKey: SeoPageKey = 'overview'
): Record<string, unknown> {
  const origin = meta.canonicalUrl.replace(/\/+$/, '');
  const entry = getPageSeoEntry(meta.service, pageKey);
  const pageUrl = entry.path === '/' ? `${origin}/` : `${origin}${entry.path}`;
  const ogUrl = `${origin}/api/og?portal=${meta.service}&page=${pageKey}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${meta.canonicalUrl}#app`,
        name: `${meta.brandName} (${meta.host})`,
        alternateName: ['VZ Fit', 'VZ Health', 'fit.vz.gay', 'health.vz.gay'],
        softwareVersion: CURRENT_DEV_VERSION,
        slogan: meta.taglineId,
        url: pageUrl,
        image: ogUrl,
        applicationCategory: meta.schemaCategory,
        operatingSystem: 'All',
        inLanguage: ['id-ID', 'en-US'],
        description: entry.description,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'IDR',
        },
        publisher: {
          '@type': 'Organization',
          name: 'PT Galeri Langkah Bahagia Yuwana (galbay)',
          url: 'https://vz.gay',
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${meta.canonicalUrl}#website`,
        url: meta.canonicalUrl,
        name: meta.brandName,
        description: meta.seoDescription,
        inLanguage: ['id-ID', 'en-US'],
        publisher: {
          '@type': 'Organization',
          name: 'PT Galeri Langkah Bahagia Yuwana (galbay)',
          url: 'https://vz.gay',
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Ekosistem VZ (vz.gay)',
            item: 'https://vz.gay/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: `${meta.brandName} (${meta.host})`,
            item: meta.canonicalUrl,
          },
          ...(entry.path !== '/'
            ? [
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: entry.title,
                  item: pageUrl,
                },
              ]
            : []),
        ],
      },
    ],
  };
}

export function buildLlmsTxt(activeHost: PortalHost = FIT_HOST): string {
  const isHealth = activeHost === HEALTH_HOST;
  const primaryOrigin = isHealth ? 'https://health.vz.gay' : 'https://fit.vz.gay';

  return `# VZ Fit & VZ Health (fit.vz.gay + health.vz.gay) — ${CURRENT_DEV_VERSION}

> 2-in-1 Fitness Monitoring, Official Health RSS Aggregator, and Public Recovery Support Community Platform in the vz.gay ecosystem (operated by PT Galeri Langkah Bahagia Yuwana / galbay). Deployed as a single Next.js 15 App Router monorepo on Cloudflare Workers serving both fit.vz.gay and health.vz.gay with dual isolated Cloudflare D1 databases and Auth0 JWKS SSO security.

## Active Portal & Ecosystem
- Current Host: ${primaryOrigin}/
- Companion Subdomain: ${isHealth ? 'https://fit.vz.gay/' : 'https://health.vz.gay/'}
- Release Version: ${CURRENT_DEV_VERSION} ([Changelog](${primaryOrigin}/changelog))
- Ecosystem Directory: https://vz.gay/
- Environmental Synergy Partner: https://green.vz.gay/

## Core Multi-Page Routes (2-in-1 Multi-Host Monorepo)
- [VZ Fit Overview (fit.vz.gay)](https://fit.vz.gay/): Hub overview & live Open-Meteo outdoor air readiness.
  - [BMI & Body Tracker (/bmi)](https://fit.vz.gay/bmi): Asia-Pacific/Kemenkes RI & WHO BMI calculator, BMR/TDEE, dynamic hydration target, guest IndexedDB persistence with automatic Auth0 account binding.
  - [Daily Workouts & Millisecond Stopwatch (/workouts)](https://fit.vz.gay/workouts): MET-calibrated workout log & drift-free millisecond interval stopwatch (MM:SS.mmm).
  - [Connectors, GPX & Nutrition (/connectors)](https://fit.vz.gay/connectors): Strava, Google Fit, Garmin, Apple Health, Fitbit, VZ Green connectors, real Haversine .gpx route parser, and Nusantara macro + food CO2e estimator.
  - [Sports Community (/community)](https://fit.vz.gay/community): Chronological public sports timeline with cheers and threaded replies.
- [VZ Health Overview (health.vz.gay)](https://health.vz.gay/): Hub overview & respiratory air readiness.
  - [Official Health RSS (/feeds)](https://health.vz.gay/feeds): Server-side SSRF-safe RSS/Atom aggregator (Kemenkes RI Sehat Negeriku, Antara Kesehatan, WHO, NIH MedlinePlus, CDC).
  - [Recovery Timeline (/recovery)](https://health.vz.gay/recovery): Chronological public recovery & wellness support community with anonymous posting and peer encouragement.
  - [Daily Wellness Check-in (/checkin)](https://health.vz.gay/checkin): Personal sleep, hydration, resting HR, mood, stress, and rehab habit tracker.
  - [Official Health Directory (/directory)](https://health.vz.gay/directory): Indonesian emergency medical hotlines (119 PSC, 112, Kemenkes Mental Health, BPJS 165) and clinical disclaimer.
- [Development Changelog (/changelog)](${primaryOrigin}/changelog): SemVer release history from v0.1.0-dev to ${CURRENT_DEV_VERSION}.

## Public Discovery & Machine-Readable Endpoints
- [Concise AI Guide (llms.txt)](${primaryOrigin}/llms.txt)
- [Full Technical & Domain Reference (llms-full.txt)](${primaryOrigin}/llms-full.txt)
- [Alias AI Guide (llvm.txt)](${primaryOrigin}/llvm.txt)
- [Alias Full Reference (llvm-full.txt)](${primaryOrigin}/llvm-full.txt)
- [Team & Stack Attribution (humans.txt)](${primaryOrigin}/humans.txt)
- [Robots Policy (robots.txt)](${primaryOrigin}/robots.txt)
- [XML Sitemap (sitemap.xml)](${primaryOrigin}/sitemap.xml)
- [Dynamic OpenGraph Card Generator (/api/og)](${primaryOrigin}/api/og?portal=${isHealth ? 'health' : 'fit'}&page=overview)
- [Adaptive VZ Monogram Icon (/api/icon)](${primaryOrigin}/api/icon?portal=${isHealth ? 'health' : 'fit'})
- [Outdoor Air Quality & Workout Readiness API](${primaryOrigin}/api/environment?city=jakarta)
- [Official Health RSS Aggregator API](${primaryOrigin}/api/health-feeds)
- [Dynamic Host-Aware PWA Manifest](${primaryOrigin}/api/pwa-manifest?portal=${isHealth ? 'health' : 'fit'})
`;
}

export function buildLlmsFullTxt(activeHost: PortalHost = FIT_HOST): string {
  const isHealth = activeHost === HEALTH_HOST;
  const primaryOrigin = isHealth ? 'https://health.vz.gay' : 'https://fit.vz.gay';

  return `# VZ Fit & VZ Health — Complete Architecture, Security, SEO & Domain Reference (${CURRENT_DEV_VERSION})

> Canonical Subdomains: https://fit.vz.gay (VZ Fit) & https://health.vz.gay (VZ Health)
> Request Host: ${primaryOrigin}
> Version: ${CURRENT_DEV_VERSION} (${primaryOrigin}/changelog)
> Operator: PT Galeri Langkah Bahagia Yuwana (galbay) — https://vz.gay
> Deployment Target: Cloudflare Workers (@opennextjs/cloudflare, single Worker + 2 Isolated D1 Databases + KV + Cron)

---

## 1. Multi-Host 2-in-1 Architecture (1 Repo, 1 Worker, 2 Subdomains, 2 D1 Databases)

Following the established VZ ecosystem multi-host & 1-app-1-DB pattern (vzbuilder, vzrtc, vzdesk, vzmail):
- A single Cloudflare Worker (\`vzfithealth\`) owns two explicit top-level routes on zone \`vz.gay\` and two strictly isolated Cloudflare D1 databases (APAC):
  1. \`fit.vz.gay/*\` → resolves portal \`fit\` (VZ Fit) → D1 binding \`DB_FIT\` (\`vz_fit_db\`)
  2. \`health.vz.gay/*\` → resolves portal \`health\` (VZ Health) → D1 binding \`DB_HEALTH\` (\`vz_health_db\`)
- Host detection inspects \`?portal=\`, \`?host=\`, pathname prefix (\`/fit\`, \`/health\`), \`X-VZ-Portal-Host\`, \`X-Forwarded-Host\`, and \`Host\` headers.
- Metadata (HTML title, meta description, adaptive VZ monogram favicon, dynamic 1200×630 OpenGraph cards, Twitter cards, Schema.org JSON-LD, PWA manifest, and AI crawler files) adapts dynamically to the active subdomain and route.

---

## 2. Hardened Auth0 SSO & Edge Security Architecture (${CURRENT_DEV_VERSION})

- **Identity Provider**: \`accounts.vz.gay\` (Auth0 Universal Login with PKCE).
- **Volatile Memory Token Policy**: Access tokens are stored strictly in volatile JavaScript memory (\`cacheLocation: 'memory'\`) and are never written to \`localStorage\` or URLs.
- **Strict Subdomain Session Isolation**: Signing into \`fit.vz.gay\` sets an explicit opt-in flag scoped to \`fit\` only and never auto-authenticates \`health.vz.gay\` unless the user explicitly signs in on \`health.vz.gay\`.
- **Server-Side RS256 JWKS Signature Verification**: \`GET /api/auth/session\` validates 3-segment JWT access tokens cryptographically against \`https://accounts.vz.gay/.well-known/jwks.json\` using Web Crypto API (\`RSASSA-PKCS1-v1_5\` SHA-256) with \`/userinfo\` fallback for opaque tokens.
- **SHA-256 Token Cache & Logout Purge**: In-memory server verification cache keys are hashed via SHA-256 (\`crypto.subtle.digest('SHA-256', ...)\`) and purged immediately via \`DELETE /api/auth/session\` on sign-out.
- **CSRF/Origin Guard & Rate Limiter**: API endpoints validate \`Origin\` against trusted \`*.vz.gay\` hosts, require \`X-Requested-With: VZ-Web-Client\` on session mutations, and enforce sliding-window per-IP rate limiting.
- **Edge Security Headers**: Middleware attaches \`Content-Security-Policy\`, \`Strict-Transport-Security\`, \`X-Content-Type-Options: nosniff\`, \`Referrer-Policy: strict-origin-when-cross-origin\`, and \`Permissions-Policy\`.

---

## 3. VZ Fit (fit.vz.gay) — Scientific & Feature Specification

### 3.1 Body Mass Index (BMI / IMT) & Metabolic Engine (\`/bmi\`)
- Formula: \`BMI = weight_kg / (height_m ^ 2)\`
- Dual Classification Standards:
  - **Asia-Pacific / Kemenkes RI**: Underweight (<18.5), Normal (18.5–22.9), Overweight (23.0–24.9), Obese I (25.0–29.9), Obese II (>=30.0)
  - **WHO Global**: Underweight (<18.5), Normal (18.5–24.9), Overweight (25.0–29.9), Obese I (30.0–34.9), Obese II (>=35.0)
- **BMR (Mifflin-St Jeor)** & **TDEE** + **Dynamic Daily Hydration Target** (\`35 ml/kg\` + \`12 ml/workout min\` + live Open-Meteo heat/humidity bonus).
- Guest users can log BMI entries locally in IndexedDB; upon Auth0 login, guest records automatically bind to the authenticated account.

### 3.2 Daily Workout Planner, Millisecond Stopwatch & MET Calorie Engine (\`/workouts\`)
- Categories: Running, Cycling, Strength Training, HIIT, Swimming, Yoga/Mobility, Brisk Walking.
- MET Intensity Matrix calculates accurate kcal expenditure: \`kcal = MET * weightKg * (durationMin / 60)\`.
- Drift-free live interval stopwatch displays millisecond precision (\`MM:SS.mmm\`, 3 digits after decimal) with lap recording and direct workout log saving.

### 3.3 External Fitness Connectors, Real GPX Importer & Nusantara Nutrition (\`/connectors\`)
- Unified connectors for Strava, Google Fit / Health Connect, Garmin Connect, Apple Health, Fitbit, and VZ Green Active Commute.
- Client-side **GPX Trackpoint Parser** computes great-circle distance using the Haversine formula (\`R = 6371 km\`), cumulative positive elevation gain, elapsed duration, and average pace.
- Nusantara Nutrition & Eco-Carbon Estimator tracks calories, protein, carbohydrates, fat, and meal carbon footprint (\`kg CO2e\`).

### 3.4 Sports Community Timeline (\`/community\`)
- Open chronological public feed for run splits, strength PRs, cycling routes, and nutrition logs with interactive cheers and nested replies (zero dummy data in production).

---

## 4. VZ Health (health.vz.gay) — Public Health & Recovery Specification

### 4.1 SSRF-Safe Official Health RSS Aggregator (\`/feeds\` & \`GET /api/health-feeds\`)
Locked server-side allowlist of official public health & medical portals:
1. **Kementerian Kesehatan RI — Sehat Negeriku** (\`https://sehatnegeriku.kemkes.go.id/feed/\`)
2. **Antara News Kesehatan** (\`https://www.antaranews.com/rss/kesehatan.xml\`)
3. **World Health Organization (WHO)** (\`https://www.who.int/rss-feeds/news-english.xml\`)
4. **NIH MedlinePlus Health News** (\`https://medlineplus.gov/feeds/whatsnew.xml\`)
5. **CDC Public Health Media** (\`https://tools.cdc.gov/api/v2/resources/media/132608.rss\`)

### 4.2 Recovery & Wellness Community Timeline (\`/recovery\`)
- Chronological open peer-support space for Injury Rehab, Mental Wellness, Post-Illness Recovery, Healthy Habits, and General Support with optional Anonymous posting and peer encouragement reactions.

### 4.3 Personal Daily Wellness Check-in (\`/checkin\`) & Emergency Directory (\`/directory\`)
- Daily check-in tracks sleep hours, hydration glasses, resting heart rate (bpm), mood score (1–5), stress score (1–5), and rehab habit checklist.
- Verified Indonesian public health hotlines: PSC 119 Kemenkes, 112 National Emergency, Layanan Kesehatan Jiwa Kemenkes (healing119.id), BPJS Kesehatan Care Center 165.

---

## 5. Development Changelog & API Reference
- \`GET /changelog\` — SemVer release history (\`v0.1.0-dev\` through \`${CURRENT_DEV_VERSION}\`)
- \`GET /api/auth/session\` & \`DELETE /api/auth/session\` — RS256 JWKS / UserInfo bearer session verification & cache purge
- \`GET /api/og?portal=fit|health&page=overview|bmi|workouts|connectors|community|feeds|recovery|checkin|directory|changelog\` — Dynamic 1200×630 PNG social card generator
- \`GET /api/icon?portal=fit|health\` — Adaptive VZ monogram SVG icon
- \`GET /api/environment?city=jakarta|bandung|surabaya|yogyakarta|denpasar|semarang|makassar|medan\`
- \`GET /api/health-feeds?refresh=1\`
- \`GET /api/pwa-manifest?portal=fit|health\`
- \`GET /llms.txt\`, \`GET /llms-full.txt\`, \`GET /llvm.txt\`, \`GET /llvm-full.txt\`, \`GET /humans.txt\`
- \`GET /robots.txt\`, \`GET /sitemap.xml\`
`;
}
