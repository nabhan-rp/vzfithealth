export type ChangelogCategory = 'feature' | 'security' | 'seo_ai' | 'edge_d1';

export interface ChangelogItem {
  id: string;
  category: ChangelogCategory;
  portal: 'all' | 'fit' | 'health';
  titleId: string;
  titleEn: string;
  detailId: string;
  detailEn: string;
}

export interface ChangelogRelease {
  version: string;
  dateIso: string;
  dateDisplayId: string;
  dateDisplayEn: string;
  channel: 'dev' | 'alpha';
  headlineId: string;
  headlineEn: string;
  summaryId: string;
  summaryEn: string;
  items: ChangelogItem[];
}

export const CURRENT_DEV_VERSION = 'v0.4.0-dev';

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: 'v0.4.0-dev',
    dateIso: '2026-12-05',
    dateDisplayId: '5 Desember 2026',
    dateDisplayEn: 'December 5, 2026',
    channel: 'dev',
    headlineId: 'Penguatan Keamanan SSO Auth0 JWKS, Optimasi SEO & OpenGraph Dinamis, serta Indeks AI Crawler',
    headlineEn: 'Auth0 JWKS SSO Security Hardening, Dynamic OpenGraph & SEO Optimization, and AI Crawler Indexing',
    summaryId:
      'Memperkuat verifikasi sesi SSO Auth0 menggunakan validasi tanda tangan kriptografi RS256 JWKS di sisi server, perlindungan Origin/CSRF dan batas laju per-IP, ikon monogram VZ adaptif per subdomain, kartu sosial OpenGraph 1200×630 dinamis, halaman Changelog versi pengembangan, serta endpoint indeks AI (llms.txt, llms-full.txt, llvm.txt, llvm-full.txt, humans.txt).',
    summaryEn:
      'Hardened Auth0 SSO session verification using server-side RS256 JWKS cryptographic signature checks, Origin/CSRF and per-IP rate limiting, adaptive subdomain VZ monogram icons, dynamic 1200×630 OpenGraph social cards, development Changelog route, and AI index endpoints (llms.txt, llms-full.txt, llvm.txt, llvm-full.txt, humans.txt).',
    items: [
      {
        id: 'v040-jwks',
        category: 'security',
        portal: 'all',
        titleId: 'Verifikasi JWT RS256 JWKS Server & Cache Token SHA-256',
        titleEn: 'Server-Side RS256 JWKS JWT Verification & SHA-256 Token Cache',
        detailId:
          'Endpoint sesi (/api/auth/session) kini memvalidasi tanda tangan kriptografi JWT terhadap kunci publik JWKS accounts.vz.gay menggunakan Web Crypto API dengan fallback /userinfo, serta menyimpan kunci cache dalam bentuk digest SHA-256.',
        detailEn:
          'Session endpoint (/api/auth/session) now validates cryptographic JWT signatures against accounts.vz.gay JWKS public keys via Web Crypto API with /userinfo fallback, storing cache keys exclusively as SHA-256 digests.',
      },
      {
        id: 'v040-csrf-headers',
        category: 'security',
        portal: 'all',
        titleId: 'Proteksi Origin/CSRF, Rate Limiter, & Header Keamanan HTTP Edge',
        titleEn: 'Origin/CSRF Protection, Rate Limiter, & Edge HTTP Security Headers',
        detailId:
          'Menambahkan validasi header Origin dan X-Requested-With: VZ-Web-Client, pembatas permintaan per-IP, pemeriksaan integritas penyimpanan lokal, serta header CSP, HSTS, X-Content-Type-Options, Referrer-Policy, dan Permissions-Policy di middleware.',
        detailEn:
          'Added Origin and X-Requested-With: VZ-Web-Client validation, per-IP request rate limiting, local storage integrity checksums, and CSP, HSTS, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy headers in middleware.',
      },
      {
        id: 'v040-favicon-og',
        category: 'seo_ai',
        portal: 'all',
        titleId: 'Ikon Monogram VZ Adaptif & Kartu Share Sosmed OpenGraph 1200×630 Dinamis',
        titleEn: 'Adaptive VZ Monogram Icon & Dynamic 1200×630 OpenGraph Social Cards',
        detailId:
          'Menghadirkan ikon tab browser dan monogram TopBar yang beradaptasi otomatis antara fit.vz.gay (Emerald) dan health.vz.gay (Sky-Blue), dilengkapi generator kartu gambar /api/og untuk pratinjau WhatsApp, Telegram, Discord, dan X/Twitter.',
        detailEn:
          'Introduced browser tab favicons and TopBar monogram icons that automatically adapt between fit.vz.gay (Emerald) and health.vz.gay (Sky-Blue), paired with /api/og dynamic social card generation for WhatsApp, Telegram, Discord, and X/Twitter previews.',
      },
      {
        id: 'v040-llms-changelog',
        category: 'seo_ai',
        portal: 'all',
        titleId: 'Dokumen Indeks AI Crawler Lengkap & Halaman Riwayat Versi (/changelog)',
        titleEn: 'Comprehensive AI Crawler Index Documents & Release History (/changelog)',
        detailId:
          'Memperbarui manifest /llms.txt, /llms-full.txt, /llvm.txt, /llvm-full.txt, dan /humans.txt dengan peta rute multi-halaman terbaru serta menyediakan halaman /changelog interaktif.',
        detailEn:
          'Updated /llms.txt, /llms-full.txt, /llvm.txt, /llvm-full.txt, and /humans.txt manifests with the complete multi-page route map and launched the interactive /changelog page.',
      },
    ],
  },
  {
    version: 'v0.3.0-dev',
    dateIso: '2026-12-05',
    dateDisplayId: '5 Desember 2026',
    dateDisplayEn: 'December 5, 2026',
    channel: 'dev',
    headlineId: 'Arsitektur Multi-Halaman Next.js 15, Stopwatch Milidetik, & Build OpenNext Cloudflare',
    headlineEn: 'Next.js 15 Multi-Page Architecture, Millisecond Stopwatch, & OpenNext Cloudflare Build',
    summaryId:
      'Memisahkan modul kerja menjadi rute multi-halaman tersendiri dengan pemuatan malas (lazy loading), meningkatkan presisi stopwatch olahraga ke milidetik (MM:SS.mmm), dan mengintegrasikan pipeline build @opennextjs/cloudflare.',
    summaryEn:
      'Split workspace modules into dedicated multi-page routes with lazy loading, upgraded workout stopwatch precision to milliseconds (MM:SS.mmm), and integrated the @opennextjs/cloudflare build pipeline.',
    items: [
      {
        id: 'v030-multipage',
        category: 'feature',
        portal: 'all',
        titleId: 'Rute Multi-Halaman Dedicated dengan Lazy Loading',
        titleEn: 'Dedicated Multi-Page Routes with Lazy Loading',
        detailId:
          'Memigrasikan navigasi #section menjadi rute mandiri (/bmi, /workouts, /connectors, /community untuk VZ Fit; /feeds, /recovery, /checkin, /directory untuk VZ Health) agar beban halaman awal ringan dan cepat.',
        detailEn:
          'Migrated single-page #section navigation into dedicated routes (/bmi, /workouts, /connectors, /community for VZ Fit; /feeds, /recovery, /checkin, /directory for VZ Health) for fast initial page loads.',
      },
      {
        id: 'v030-stopwatch-ms',
        category: 'feature',
        portal: 'fit',
        titleId: 'Stopwatch Olahraga Presisi Milidetik (MM:SS.mmm)',
        titleEn: 'Millisecond-Precision Workout Stopwatch (MM:SS.mmm)',
        detailId:
          'Menambahkan penghitung milidetik 3 digit di belakang koma pada stopwatch /workouts menggunakan delta timestamp bebas-drift (35 ms interval) beserta pencatatan putaran (lap) presisi tinggi.',
        detailEn:
          'Added 3-digit millisecond counter after the decimal point on the /workouts stopwatch using drift-free timestamp deltas (35 ms interval) and high-precision lap recording.',
      },
      {
        id: 'v030-opennext-routes',
        category: 'edge_d1',
        portal: 'all',
        titleId: 'Integrasi @opennextjs/cloudflare & Top-Level Multi-Host Routes',
        titleEn: '@opennextjs/cloudflare Integration & Top-Level Multi-Host Routes',
        detailId:
          'Menyesuaikan skrip build Cloudflare Workers CI dan posisi deklarasi routes top-level di wrangler.toml agar domain fit.vz.gay/* dan health.vz.gay/* langsung tertaut otomatis saat deploy.',
        detailEn:
          'Configured Cloudflare Workers CI build scripts and top-level routes declaration in wrangler.toml so fit.vz.gay/* and health.vz.gay/* bind automatically upon deployment.',
      },
    ],
  },
  {
    version: 'v0.2.0-dev',
    dateIso: '2026-12-04',
    dateDisplayId: '4 Desember 2026',
    dateDisplayEn: 'December 4, 2026',
    channel: 'dev',
    headlineId: 'Integrasi Auth0 Universal Login, Auto-Bind IndexedDB ke Akun, & Kebijakan Zero-Dummy Produksi',
    headlineEn: 'Auth0 Universal Login Integration, IndexedDB-to-Account Auto-Binding, & Production Zero-Dummy Policy',
    summaryId:
      'Menghubungkan autentikasi SSO Auth0 (accounts.vz.gay) dengan isolasi sesi per subdomain, migrasi otomatis data lokal IndexedDB tamu ke akun saat login, serta pengosongan data demo di lingkungan produksi.',
    summaryEn:
      'Connected Auth0 Universal Login SSO (accounts.vz.gay) with per-subdomain session isolation, automatic guest IndexedDB data binding upon login, and empty initial state in production environments.',
    items: [
      {
        id: 'v020-auth0-idb',
        category: 'security',
        portal: 'all',
        titleId: 'SSO Auth0 & Auto-Bind Data Tamu IndexedDB',
        titleEn: 'Auth0 SSO & Guest IndexedDB Data Auto-Binding',
        detailId:
          'Pengguna tamu dapat menggunakan kalkulator IMT, log latihan, dan jurnal pemulihan secara lokal di IndexedDB. Saat masuk ke akun Auth0, seluruh rekaman tamu otomatis diikat ke profil pengguna.',
        detailEn:
          'Guest users can use BMI calculators, workout logs, and recovery journals locally in IndexedDB. Upon signing in with Auth0, guest records automatically bind to the authenticated profile.',
      },
      {
        id: 'v020-zero-dummy',
        category: 'edge_d1',
        portal: 'all',
        titleId: 'Kebijakan Zero-Dummy Data di Lingkungan Produksi',
        titleEn: 'Production Zero-Dummy Data Policy',
        detailId:
          'Memastikan linimasa komunitas dan riwayat metrik pada domain produksi fit.vz.gay dan health.vz.gay dimulai dalam keadaan bersih tanpa data contoh buatan.',
        detailEn:
          'Ensured community timeline and metric history on production domains fit.vz.gay and health.vz.gay start clean without synthetic sample data.',
      },
    ],
  },
  {
    version: 'v0.1.0-dev',
    dateIso: '2026-12-01',
    dateDisplayId: '1 Desember 2026',
    dateDisplayEn: 'December 1, 2026',
    channel: 'dev',
    headlineId: 'Fondasi Monorepo 2-in-1 VZ Fit & VZ Health dengan Isolasi Dual Cloudflare D1',
    headlineEn: '2-in-1 Monorepo Foundation for VZ Fit & VZ Health with Dual Cloudflare D1 Isolation',
    summaryId:
      'Rilis arsitektur awal yang melayani fit.vz.gay dan health.vz.gay dari satu Cloudflare Worker dengan pemisahan basis data D1 (vz_fit_db & vz_health_db), kalkulator IMT Asia-Pasifik Kemenkes, serta agregator RSS kesehatan resmi.',
    summaryEn:
      'Initial architectural release serving fit.vz.gay and health.vz.gay from a single Cloudflare Worker with isolated D1 databases (vz_fit_db & vz_health_db), Kemenkes Asia-Pacific BMI calculator, and official health RSS aggregator.',
    items: [
      {
        id: 'v010-dual-d1',
        category: 'edge_d1',
        portal: 'all',
        titleId: 'Router Hostname Edge & Pemisahan Dual Database D1 + KV Cache',
        titleEn: 'Edge Hostname Router & Dual D1 Database Isolation + KV Cache',
        detailId:
          'Mengarahkan trafik fit.vz.gay ke DB_FIT (vz_fit_db) dan health.vz.gay ke DB_HEALTH (vz_health_db) dengan lapisan cache FIT_HEALTH_CACHE_KV.',
        detailEn:
          'Routed fit.vz.gay traffic to DB_FIT (vz_fit_db) and health.vz.gay traffic to DB_HEALTH (vz_health_db) backed by FIT_HEALTH_CACHE_KV.',
      },
      {
        id: 'v010-bmi-feeds',
        category: 'feature',
        portal: 'all',
        titleId: 'Kalkulator IMT Standar Kemenkes/WHO & Feed Berita Kesehatan Terverifikasi',
        titleEn: 'Kemenkes/WHO Standard BMI Calculator & Verified Health News Feeds',
        detailId:
          'Menyediakan analisis komposisi tubuh (IMT Asia-Pasifik vs WHO Internasional, BMR Mifflin-St Jeor, TDEE, WHtR) di VZ Fit serta kurasi buletin WHO, Kemenkes RI, dan PubMed di VZ Health.',
        detailEn:
          'Delivered body composition analytics (Asia-Pacific vs WHO International BMI, Mifflin-St Jeor BMR, TDEE, WHtR) in VZ Fit and curated WHO, Kemenkes RI, and PubMed bulletins in VZ Health.',
      },
    ],
  },
];

export function filterChangelogReleases(
  releases: ChangelogRelease[],
  category: ChangelogCategory | 'all',
  query: string
): ChangelogRelease[] {
  const normalizedQuery = query.trim().toLowerCase();

  return releases
    .map((release) => {
      const filteredItems = release.items.filter((item) => {
        const matchesCategory = category === 'all' || item.category === category;
        if (!matchesCategory) return false;
        if (!normalizedQuery) return true;

        const haystack = [
          release.version,
          release.headlineId,
          release.headlineEn,
          item.titleId,
          item.titleEn,
          item.detailId,
          item.detailEn,
        ]
          .join(' ')
          .toLowerCase();

        return haystack.includes(normalizedQuery);
      });

      return {
        ...release,
        items: filteredItems,
      };
    })
    .filter((release) => release.items.length > 0);
}
