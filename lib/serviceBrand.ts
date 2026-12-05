import { FIT_HOST, HEALTH_HOST, resolvePortalFromRequest } from './hostRouter';
import type { PortalHost, PortalService } from './types';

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
    pageTitle: 'VZ Fit — Pelacak BMI/IMT, Workout Harian & Hub Olahraga | fit.vz.gay',
    seoDescription:
      'Pantau BMI/IMT standar Kemenkes Asia-Pasifik & WHO, catat workout harian dengan kalkulator kalori MET & GPX, kesiapan udara luar ruang Open-Meteo, dan linimasa komunitas olahraga di fit.vz.gay.',
    canonicalUrl: 'https://fit.vz.gay/',
    alternateHost: HEALTH_HOST,
    alternateName: 'VZ Health',
    accentHex: '#059669',
    themeColorDark: '#0B1220',
    ogImagePath: '/images/hero-fit.jpg',
    ogImageAlt: 'VZ Fit — Pelacak BMI/IMT, Workout Harian & Hub Olahraga Terpadu (fit.vz.gay)',
    schemaCategory: 'HealthApplication',
    keywords: [
      'VZ Fit',
      'fit.vz.gay',
      'kalkulator BMI',
      'IMT Kemenkes',
      'pelacak workout harian',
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
    pageTitle: 'VZ Health — Portal RSS Kesehatan Resmi & Komunitas Pemulihan | health.vz.gay',
    seoDescription:
      'Agregasi berita RSS kesehatan resmi dari Kemenkes RI, WHO, NIH MedlinePlus, dan CDC dipadukan dengan linimasa komunitas dukungan pemulihan publik serta check-in harian di health.vz.gay.',
    canonicalUrl: 'https://health.vz.gay/',
    alternateHost: FIT_HOST,
    alternateName: 'VZ Fit',
    accentHex: '#0284C7',
    themeColorDark: '#0B1220',
    ogImagePath: '/images/hero-health.jpg',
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

export function buildPortalJsonLd(meta: PortalBrandMeta): Record<string, unknown> {
  const origin = meta.canonicalUrl.replace(/\/+$/, '');
  const ogUrl = `${origin}${meta.ogImagePath}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${meta.canonicalUrl}#app`,
        name: `${meta.brandName} (${meta.host})`,
        alternateName: ['VZ Fit', 'VZ Health', 'fit.vz.gay', 'health.vz.gay'],
        slogan: meta.taglineId,
        url: meta.canonicalUrl,
        image: ogUrl,
        applicationCategory: meta.schemaCategory,
        operatingSystem: 'All',
        inLanguage: ['id-ID', 'en-US'],
        description: meta.seoDescription,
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
    ],
  };
}

export function buildLlmsTxt(activeHost: PortalHost = FIT_HOST): string {
  const isHealth = activeHost === HEALTH_HOST;
  const primaryOrigin = isHealth ? 'https://health.vz.gay' : 'https://fit.vz.gay';

  return `# VZ Fit & VZ Health (fit.vz.gay + health.vz.gay)

> 2-in-1 Fitness Monitoring, Official Health RSS Aggregator, and Public Recovery Support Community Platform in the vz.gay ecosystem (operated by PT Galeri Langkah Bahagia Yuwana / galbay). Deployed as a single Next.js monorepo on Cloudflare Workers serving both fit.vz.gay and health.vz.gay.

## Active Portal
- Current Host: ${primaryOrigin}/
- Companion Subdomain: ${isHealth ? 'https://fit.vz.gay/' : 'https://health.vz.gay/'}
- Ecosystem Directory: https://vz.gay/
- Environmental Synergy Partner: https://green.vz.gay/

## Core Services (2-in-1 Multi-Host, Multi-Page Monorepo)
- [VZ Fit Overview (fit.vz.gay)](https://fit.vz.gay/): Hub overview & live Open-Meteo outdoor air readiness.
  - [BMI & Body Tracker (/bmi)](https://fit.vz.gay/bmi): Asia-Pacific/Kemenkes RI & WHO BMI calculator, BMR/TDEE, dynamic hydration target, guest IndexedDB persistence with automatic Auth0 account binding.
  - [Daily Workouts & Timer (/workouts)](https://fit.vz.gay/workouts): MET-calibrated workout log & live interval stopwatch.
  - [Connectors, GPX & Nutrition (/connectors)](https://fit.vz.gay/connectors): Strava, Google Fit, Garmin, Apple Health, Fitbit, VZ Green connectors, real Haversine .gpx route parser, and Nusantara macro + food CO2e estimator.
  - [Sports Community (/community)](https://fit.vz.gay/community): Chronological public sports timeline with cheers and threaded replies.
- [VZ Health Overview (health.vz.gay)](https://health.vz.gay/): Hub overview & respiratory air readiness.
  - [Official Health RSS (/feeds)](https://health.vz.gay/feeds): Server-side SSRF-safe RSS/Atom aggregator (Kemenkes RI Sehat Negeriku, Antara Kesehatan, WHO, NIH MedlinePlus, CDC).
  - [Recovery Timeline (/recovery)](https://health.vz.gay/recovery): Chronological public recovery & wellness support community with anonymous posting and peer encouragement.
  - [Daily Wellness Check-in (/checkin)](https://health.vz.gay/checkin): Personal sleep, hydration, resting HR, mood, stress, and rehab habit tracker.
  - [Official Health Directory (/directory)](https://health.vz.gay/directory): Indonesian emergency medical hotlines (119 PSC, 112, Kemenkes Mental Health, BPJS 165) and clinical disclaimer.

## Public Discovery & Machine-Readable Endpoints
- [Concise AI Guide (llms.txt)](${primaryOrigin}/llms.txt)
- [Full Technical & Domain Reference (llms-full.txt)](${primaryOrigin}/llms-full.txt)
- [Alias AI Guide (llvm.txt)](${primaryOrigin}/llvm.txt)
- [Alias Full Reference (llvm-full.txt)](${primaryOrigin}/llvm-full.txt)
- [Robots Policy (robots.txt)](${primaryOrigin}/robots.txt)
- [XML Sitemap (sitemap.xml)](${primaryOrigin}/sitemap.xml)
- [Outdoor Air Quality & Workout Readiness API](${primaryOrigin}/api/environment?city=jakarta)
- [Official Health RSS Aggregator API](${primaryOrigin}/api/health-feeds)
- [Dynamic Host-Aware PWA Manifest](${primaryOrigin}/api/pwa-manifest?portal=${isHealth ? 'health' : 'fit'})
`;
}

export function buildLlmsFullTxt(activeHost: PortalHost = FIT_HOST): string {
  const isHealth = activeHost === HEALTH_HOST;
  const primaryOrigin = isHealth ? 'https://health.vz.gay' : 'https://fit.vz.gay';

  return `# VZ Fit & VZ Health — Complete Architecture & Domain Reference

> Canonical Subdomains: https://fit.vz.gay (VZ Fit) & https://health.vz.gay (VZ Health)
> Request Host: ${primaryOrigin}
> Operator: PT Galeri Langkah Bahagia Yuwana (galbay) — https://vz.gay
> Deployment Target: Cloudflare Workers (OpenNext Cloudflare Adapter, single Worker + 2 Isolated D1 Databases + KV + Cron)

---

## 1. Multi-Host 2-in-1 Architecture (1 Repo, 1 Worker, 2 Subdomains, 2 D1 Databases)

Following the established VZ ecosystem multi-host & 1-app-1-DB pattern (vzbuilder, vzrtc, vzdesk, vzmail):
- A single Cloudflare Worker (\`vzfithealth\`) owns two explicit non-conflicting routes on zone \`vz.gay\` and two strictly isolated Cloudflare D1 databases (APAC):
  1. \`fit.vz.gay/*\` → resolves portal \`fit\` (VZ Fit) → D1 binding \`DB_FIT\` (\`vz_fit_db\`)
  2. \`health.vz.gay/*\` → resolves portal \`health\` (VZ Health) → D1 binding \`DB_HEALTH\` (\`vz_health_db\`)
- Host detection inspects \`?portal=\`, \`?host=\`, pathname prefix (\`/fit\`, \`/health\`), \`X-VZ-Portal-Host\`, \`X-Forwarded-Host\`, and \`Host\` headers.
- Metadata (HTML title, meta description, OpenGraph, Twitter cards, Schema.org JSON-LD, PWA manifest, and AI crawler files) adapts dynamically to the active subdomain.

---

## 2. VZ Fit (fit.vz.gay) — Scientific & Feature Specification

### 2.1 Body Mass Index (BMI / IMT) & Metabolic Engine
- Formula: \`BMI = weight_kg / (height_m ^ 2)\`
- Dual Classification Standards:
  - **Asia-Pacific / Kemenkes RI**: Underweight (<18.5), Normal (18.5–22.9), Overweight (23.0–24.9), Obese I (25.0–29.9), Obese II (>=30.0)
  - **WHO Global**: Underweight (<18.5), Normal (18.5–24.9), Overweight (25.0–29.9), Obese I (30.0–34.9), Obese II (>=35.0)
- **BMR (Mifflin-St Jeor)**:
  - Male: \`10 * weightKg + 6.25 * heightCm - 5 * age + 5\`
  - Female: \`10 * weightKg + 6.25 * heightCm - 5 * age - 161\`
- **TDEE**: BMR multiplied by activity factor (Sedentary 1.2, Light 1.375, Moderate 1.55, Active 1.725, Athlete 1.9).
- **Dynamic Daily Hydration Target**: Baseline \`35 ml/kg\` body weight + \`12 ml\` per workout minute + heat/humidity bonus from live Open-Meteo ambient weather data.

### 2.2 Daily Workout Planner, Stopwatch & MET Calorie Engine
- Categories: Running, Cycling, Strength Training, HIIT, Swimming, Yoga/Mobility, Brisk Walking.
- MET Intensity Matrix calculates accurate kcal expenditure: \`kcal = MET * weightKg * (durationMin / 60)\`.
- Running & Cycling entries compute real pace (\`mm:ss /km\`) and average speed (\`km/h\`).
- Built-in live workout timer supports Start, Pause, Lap tracking, and direct save to the workout log.

### 2.3 External Fitness Connectors & Real GPX Importer
- Unified dashboard for Strava, Google Fit / Health Connect, Garmin Connect, Apple Health, Fitbit, and VZ Green Active Commute.
- Built-in client-side **GPX Trackpoint Parser** computes actual great-circle distance using the Haversine formula (\`R = 6371 km\`), cumulative positive elevation gain, elapsed duration, and average pace from uploaded \`.gpx\` files.

### 2.4 VZ Green Environmental Fitness Synergy (Open-Meteo Integration)
- Inspired by \`green.vz.gay\` (\`github.com/nabhan-rp/vzgreen\`), server route \`GET /api/environment?city=<id>\` fetches live air quality (US AQI, PM2.5, PM10, Ozone, ambient CO2 ppm) and weather (Temperature, Humidity, Wind Speed, UV Index) from Open-Meteo using a strict SSRF-safe host allowlist.
- Computes an **Outdoor Workout Readiness Score (0–100)** and tailored advisory for outdoor athletes and respiratory-sensitive individuals.
- Nusantara Nutrition & Eco-Carbon Estimator tracks calories, protein, carbohydrates, fat, and meal carbon footprint (\`kg CO2e\`) aligned with \`green.vz.gay/carbon\`.

### 2.5 Sports Community Timeline & Isolated Auth0 Access
- Open chronological public feed for run splits, strength PRs, cycling routes, and nutrition logs with interactive cheers and nested replies.
- Guests can browse all feeds freely and use the BMI/IMT tracker with local IndexedDB persistence; upon Auth0 sign-in (\`accounts.vz.gay\`), guest BMI logs automatically bind to the authenticated account. Subdomain sessions (\`fit.vz.gay\` vs \`health.vz.gay\`) remain strictly isolated with no cross-subdomain auto-login.

---

## 3. VZ Health (health.vz.gay) — Public Health & Recovery Specification

### 3.1 SSRF-Safe Official Health RSS Aggregator (\`GET /api/health-feeds\`)
Locked server-side allowlist of official public health & medical portals (client URLs are never fetched):
1. **Kementerian Kesehatan RI — Sehat Negeriku** (\`https://sehatnegeriku.kemkes.go.id/feed/\`) — National Government
2. **Antara News Kesehatan** (\`https://www.antaranews.com/rss/kesehatan.xml\`) — National Health News
3. **World Health Organization (WHO)** (\`https://www.who.int/rss-feeds/news-english.xml\`) — Global Health Authority
4. **NIH MedlinePlus Health News** (\`https://medlineplus.gov/feeds/whatsnew.xml\`) — Medical Research & Guidance
5. **CDC Public Health Media** (\`https://tools.cdc.gov/api/v2/resources/media/132608.rss\`) — Global Disease Prevention

### 3.2 Recovery & Wellness Community Timeline
- Chronological open peer-support space for public recovery updates and mutual encouragement.
- Categories: Injury Rehab, Mental Wellness, Post-Illness Recovery, Healthy Habits, General Support.
- Privacy-first options: display name or Anonymous posting, mood check-in state, optional recovery milestone label, peer encouragement reactions (Semangat, Peluk Hangat, Bangga), and threaded replies (Auth0 sign-in required for posting/replies).

### 3.3 Personal Daily Wellness Check-in & Emergency Directory
- Daily check-in tracks sleep hours, hydration glasses, resting heart rate (bpm), mood score (1–5), stress score (1–5), and rehab habit checklist.
- Verified Indonesian public health hotlines: PSC 119 Kemenkes, 112 National Emergency, Layanan Kesehatan Jiwa Kemenkes (healing119.id), BPJS Kesehatan Care Center 165.
- Medical disclaimer: Informational and peer-support platform only; not a substitute for licensed clinical diagnosis or emergency care.

---

## 4. API & Crawler Reference
- \`GET /api/environment?city=jakarta|bandung|surabaya|yogyakarta|denpasar|semarang|makassar|medan\`
- \`GET /api/health-feeds?refresh=1\`
- \`GET /api/pwa-manifest?portal=fit|health\`
- \`GET /llms.txt\`, \`GET /llms-full.txt\`, \`GET /llvm.txt\`, \`GET /llvm-full.txt\`
- \`GET /robots.txt\`, \`GET /sitemap.xml\`
`;
}
