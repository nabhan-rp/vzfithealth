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

export const CURRENT_DEV_VERSION = 'v0.6.0-dev';

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: 'v0.6.0-dev',
    dateIso: '2026-12-14',
    dateDisplayId: '14 Desember 2026',
    dateDisplayEn: 'December 14, 2026',
    channel: 'dev',
    headlineId: 'Ekspansi Holistik Kesehatan Fisik & Mental VZ Health (/mental, PHQ-9/GAD-7, Jurnal Emosi & Curhat Anonim)',
    headlineEn: 'Holistic Physical & Mental Health Expansion on VZ Health (/mental, PHQ-9/GAD-7, Emotion Journal & Anonymous Support)',
    summaryId:
      'Memperluas health.vz.gay menjadi platform kesehatan fisik dan mental terpadu dengan halaman khusus /mental (latihan napas terpandu, grounding 5-4-3-2-1, skrining mandiri PHQ-9 & GAD-7), jurnal emosi & afirmasi di /checkin yang terbuka untuk tamu, ruang curhat anonim di /recovery, serta kanal berita dan direktori krisis psikologis resmi.',
    summaryEn:
      'Expanded health.vz.gay into a unified physical and mental health hub featuring a dedicated /mental page (guided breathing, 5-4-3-2-1 grounding, non-diagnostic PHQ-9 & GAD-7 screeners), guest-accessible emotion & affirmation check-ins, anonymous mental support mode in /recovery, and verified mental health news & crisis directories.',
    items: [
      {
        id: 'v060-mental-hub',
        category: 'feature',
        portal: 'health',
        titleId: 'Halaman Khusus /mental: Napas Terpandu, Grounding 5-4-3-2-1 & Skrining PHQ-9/GAD-7',
        titleEn: 'Dedicated /mental Hub: Guided Breathing, 5-4-3-2-1 Grounding & PHQ-9/GAD-7 Screeners',
        detailId:
          'Hadir protokol pernapasan Box 4-4-4-4, Relaksasi 4-7-8, dan Resonance 4-6 dengan timer bebas-drift, panduan Grounding sensorik 5-4-3-2-1, serta skrining refleksi mandiri PHQ-9 & GAD-7 lengkap dengan penafian non-diagnostik dan jaring pengaman krisis otomatis.',
        detailEn:
          'Added Box 4-4-4-4, 4-7-8 Relaxation, and 4-6 Resonance guided breathing timers, interactive 5-4-3-2-1 sensory grounding, and non-diagnostic PHQ-9 & GAD-7 self-screeners with automatic crisis safety routing.',
      },
      {
        id: 'v060-checkin-emotion',
        category: 'feature',
        portal: 'health',
        titleId: 'Jurnal Emosi, Pemicu Stres & Afirmasi Harian di /checkin (Bebas Tamu & Auto-Taut)',
        titleEn: 'Emotion Journal, Stress Triggers & Daily Affirmations in /checkin (Guest-Friendly & Auto-Linked)',
        detailId:
          'Check-in harian kini mencakup pemilih emosi, pemicu stres, afirmasi harian, dan daftar perawatan mental yang langsung bisa dipakai tamu secara lokal lalu otomatis digabung saat masuk Akun VZ.',
        detailEn:
          'Daily check-ins now include emotion tags, stress triggers, daily affirmations, and mental self-care checklists usable locally by guests and automatically linked upon VZ Account sign-in.',
      },
      {
        id: 'v060-curhat-feeds-dir',
        category: 'feature',
        portal: 'health',
        titleId: 'Ruang Curhat Anonim, Kanal RSS Kesehatan Jiwa & Direktori Krisis Psikologis',
        titleEn: 'Anonymous Mental Support Space, Mental Health RSS Filter & Psychological Crisis Directory',
        detailId:
          'Menambahkan pintasan Curhat Anonim & penanda konten sensitif di /recovery, filter khusus Kesehatan Jiwa di /feeds (Kemenkes, WHO, NIMH), serta pemisahan kontak krisis psikologis (healing119.id, SEJIWA/HIMPSI, Into The Light, SAPA 129) di /directory.',
        detailEn:
          'Added 1-click Anonymous Support & optional content notes in /recovery, a dedicated Mental Health filter in /feeds (Kemenkes, WHO, NIMH), and categorized psychological crisis contacts (healing119.id, SEJIWA/HIMPSI, Into The Light, SAPA 129) in /directory.',
      },
    ],
  },
  {
    version: 'v0.5.0-dev',
    dateIso: '2026-12-09',
    dateDisplayId: '9 Desember 2026',
    dateDisplayEn: 'December 9, 2026',
    channel: 'dev',
    headlineId: 'Migrasi Penuh ke Akun VZ (accounts.vz.gay), Tautan Profil myaccount.vz.gay, & Brankas AES-256-GCM',
    headlineEn: 'Full Migration to VZ Account (accounts.vz.gay), myaccount.vz.gay Profile Integration, & AES-256-GCM Vault',
    summaryId:
      'Beralih penuh ke autentikasi terpadu Akun VZ (accounts.vz.gay) dengan dukungan kesinambungan riwayat akun lama, menautkan tombol profil langsung ke myaccount.vz.gay beserta ringkasan aktivitas privat, serta brankas kredensial konektor olahraga terenkripsi AES-256-GCM multi-pengguna.',
    summaryEn:
      'Transitioned fully to unified VZ Account (accounts.vz.gay) authentication with seamless legacy history continuity, linked profile controls directly to myaccount.vz.gay with privacy-first activity summaries, and shipped the multi-user AES-256-GCM encrypted connector vault.',
    items: [
      {
        id: 'v050-vz-account',
        category: 'security',
        portal: 'all',
        titleId: 'Autentikasi Terpadu Akun VZ & Kesinambungan Riwayat Pengguna',
        titleEn: 'Unified VZ Account Sign-In & User History Continuity',
        detailId:
          'Masuk dan daftar kini menggunakan Akun VZ (accounts.vz.gay) dengan perlindungan sesi terisolasi per subdomain serta pengenalan identitas ganda agar catatan olahraga dan kesehatan sebelumnya tetap terbaca utuh.',
        detailEn:
          'Sign-in and registration now use VZ Account (accounts.vz.gay) with per-subdomain session isolation and dual-identity continuity so prior fitness and wellness logs remain intact.',
      },
      {
        id: 'v050-myaccount-summary',
        category: 'feature',
        portal: 'all',
        titleId: 'Integrasi Profil & Ringkasan Aktivitas ke myaccount.vz.gay',
        titleEn: 'Profile & Activity Summary Integration with myaccount.vz.gay',
        detailId:
          'Tombol profil di fit.vz.gay dan health.vz.gay kini tertaut langsung ke myaccount.vz.gay, menampilkan ringkasan angka aktivitas dan target aktif secara privat tanpa membuka detail catatan medis sensitif.',
        detailEn:
          'Profile actions on fit.vz.gay and health.vz.gay now link directly to myaccount.vz.gay, sharing privacy-preserving aggregate counts of activity logs and active goals without exposing sensitive medical notes.',
      },
      {
        id: 'v050-connector-vault',
        category: 'security',
        portal: 'fit',
        titleId: 'Brankas Variabel Konektor Terenkripsi AES-256-GCM Multi-Pengguna',
        titleEn: 'Multi-User AES-256-GCM Encrypted Connector Variables Vault',
        detailId:
          'Pengguna dapat mengisi dan mengelola kredensial Strava, Google Fit, Garmin, Apple Health, Fitbit, dan VZ Green langsung dari dashboard web dengan enkripsi AES-256-GCM per akun dan pratinjau tersamar.',
        detailEn:
          'Users can configure Strava, Google Fit, Garmin, Apple Health, Fitbit, and VZ Green credentials directly in the web dashboard with per-account AES-256-GCM encryption and masked previews.',
      },
    ],
  },
  {
    version: 'v0.4.0-dev',
    dateIso: '2026-12-05',
    dateDisplayId: '5 Desember 2026',
    dateDisplayEn: 'December 5, 2026',
    channel: 'dev',
    headlineId: 'Penguatan Keamanan Sesi, Optimasi SEO & OpenGraph Dinamis, serta Indeks AI Crawler',
    headlineEn: 'Session Security Hardening, Dynamic OpenGraph & SEO Optimization, and AI Crawler Indexing',
    summaryId:
      'Memperkuat verifikasi sesi akun dengan pemeriksaan tanda tangan kriptografi, perlindungan Origin/CSRF dan batas laju permintaan, ikon monogram VZ adaptif per subdomain, kartu sosial OpenGraph 1200×630 dinamis, halaman Changelog versi pengembangan, serta dokumen indeks AI.',
    summaryEn:
      'Hardened account session verification with cryptographic signature checks, Origin/CSRF protection and rate limiting, adaptive subdomain VZ monogram icons, dynamic 1200×630 OpenGraph social cards, development Changelog route, and AI index documents.',
    items: [
      {
        id: 'v040-crypto-session',
        category: 'security',
        portal: 'all',
        titleId: 'Verifikasi Tanda Tangan Kriptografi & Perlindungan Token Memori',
        titleEn: 'Cryptographic Signature Verification & Memory-Only Token Protection',
        detailId:
          'Sesi akun diverifikasi secara kriptografi dengan penyimpanan token sementara di memori aktif dan pembersihan otomatis seketika pengguna keluar.',
        detailEn:
          'Account sessions are verified cryptographically with volatile memory-only token handling and immediate cleanup on sign-out.',
      },
      {
        id: 'v040-csrf-headers',
        category: 'security',
        portal: 'all',
        titleId: 'Proteksi Origin/CSRF, Rate Limiter, & Header Keamanan HTTP',
        titleEn: 'Origin/CSRF Protection, Rate Limiter, & HTTP Security Headers',
        detailId:
          'Menambahkan validasi asal permintaan (Origin), pembatas permintaan otomatis, pemeriksaan integritas penyimpanan lokal, serta header keamanan CSP, HSTS, dan Referrer-Policy.',
        detailEn:
          'Added request Origin validation, automatic rate limiting, local storage integrity checksums, and CSP, HSTS, and Referrer-Policy security headers.',
      },
      {
        id: 'v040-favicon-og',
        category: 'seo_ai',
        portal: 'all',
        titleId: 'Ikon Monogram VZ Adaptif & Kartu Share Sosmed OpenGraph 1200×630 Dinamis',
        titleEn: 'Adaptive VZ Monogram Icon & Dynamic 1200×630 OpenGraph Social Cards',
        detailId:
          'Menghadirkan ikon tab browser dan monogram TopBar yang beradaptasi otomatis antara fit.vz.gay (Emerald) dan health.vz.gay (Sky-Blue), dilengkapi kartu gambar dinamis untuk pratinjau WhatsApp, Telegram, Discord, dan X/Twitter.',
        detailEn:
          'Introduced browser tab favicons and TopBar monogram icons that automatically adapt between fit.vz.gay (Emerald) and health.vz.gay (Sky-Blue), paired with dynamic social card generation for WhatsApp, Telegram, Discord, and X/Twitter previews.',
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
    headlineId: 'Arsitektur Multi-Halaman Cepat & Stopwatch Presisi Milidetik',
    headlineEn: 'Fast Multi-Page Architecture & Millisecond-Precision Stopwatch',
    summaryId:
      'Memisahkan modul kerja menjadi rute multi-halaman tersendiri dengan pemuatan malas (lazy loading), meningkatkan presisi stopwatch olahraga ke milidetik (MM:SS.mmm), dan mengoptimalkan rute multi-domain fit.vz.gay dan health.vz.gay.',
    summaryEn:
      'Split workspace modules into dedicated multi-page routes with lazy loading, upgraded workout stopwatch precision to milliseconds (MM:SS.mmm), and optimized multi-domain routing for fit.vz.gay and health.vz.gay.',
    items: [
      {
        id: 'v030-multipage',
        category: 'feature',
        portal: 'all',
        titleId: 'Rute Multi-Halaman Dedicated dengan Lazy Loading',
        titleEn: 'Dedicated Multi-Page Routes with Lazy Loading',
        detailId:
          'Memigrasikan navigasi bagian menjadi rute mandiri (/bmi, /workouts, /connectors, /community untuk VZ Fit; /feeds, /recovery, /checkin, /directory untuk VZ Health) agar beban halaman awal ringan dan cepat.',
        detailEn:
          'Migrated single-page section navigation into dedicated routes (/bmi, /workouts, /connectors, /community for VZ Fit; /feeds, /recovery, /checkin, /directory for VZ Health) for fast initial page loads.',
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
        id: 'v030-multihost-routes',
        category: 'edge_d1',
        portal: 'all',
        titleId: 'Rute Multi-Domain Otomatis fit.vz.gay & health.vz.gay',
        titleEn: 'Automatic Multi-Domain Routing for fit.vz.gay & health.vz.gay',
        detailId:
          'Menyelaraskan pemetaan domain ganda agar fit.vz.gay dan health.vz.gay langsung menyajikan tema, navigasi, dan metadata masing-masing secara otomatis.',
        detailEn:
          'Aligned dual-domain routing so fit.vz.gay and health.vz.gay automatically present their respective themes, navigation, and metadata.',
      },
    ],
  },
  {
    version: 'v0.2.0-dev',
    dateIso: '2026-12-04',
    dateDisplayId: '4 Desember 2026',
    dateDisplayEn: 'December 4, 2026',
    channel: 'dev',
    headlineId: 'Penautan Otomatis Data Lokal Tamu ke Akun & Kebijakan Data Bersih Produksi',
    headlineEn: 'Automatic Guest Local Data Binding & Clean Production Data Policy',
    summaryId:
      'Menghadirkan isolasi sesi per subdomain, pemindahan otomatis catatan lokal tamu ke akun saat pengguna masuk, serta kondisi awal bersih tanpa data contoh buatan di domain produksi.',
    summaryEn:
      'Delivered per-subdomain session isolation, automatic migration of local guest records upon sign-in, and clean empty initial state without synthetic sample data on production domains.',
    items: [
      {
        id: 'v020-guest-bind',
        category: 'security',
        portal: 'all',
        titleId: 'Isolasi Subdomain & Penautan Otomatis Catatan Tamu',
        titleEn: 'Subdomain Isolation & Automatic Guest Record Binding',
        detailId:
          'Pengunjung tamu dapat langsung memakai kalkulator IMT, log latihan, dan jurnal pemulihan di perangkat. Saat masuk ke Akun VZ, seluruh rekaman tamu otomatis ditautkan ke profil pengguna.',
        detailEn:
          'Guest visitors can immediately use the BMI calculator, workout logs, and recovery journal on their device. Upon signing in with VZ Account, guest records automatically bind to the user profile.',
      },
      {
        id: 'v020-zero-dummy',
        category: 'edge_d1',
        portal: 'all',
        titleId: 'Kebijakan Data Bersih di Lingkungan Produksi',
        titleEn: 'Clean Production Data Policy',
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
    headlineId: 'Fondasi Platform 2-in-1 VZ Fit & VZ Health dengan Pemisahan Data Layanan',
    headlineEn: '2-in-1 VZ Fit & VZ Health Platform Foundation with Service Data Isolation',
    summaryId:
      'Rilis awal platform terpadu untuk fit.vz.gay dan health.vz.gay dengan pemisahan penyimpanan data antar-layanan, kalkulator IMT Asia-Pasifik Kemenkes, serta agregator berita RSS kesehatan resmi.',
    summaryEn:
      'Initial unified platform release for fit.vz.gay and health.vz.gay with isolated per-service storage, Kemenkes Asia-Pacific BMI calculator, and official health RSS news aggregator.',
    items: [
      {
        id: 'v010-dual-isolation',
        category: 'edge_d1',
        portal: 'all',
        titleId: 'Pemisahan Domain & Penyimpanan Terisolasi fit.vz.gay & health.vz.gay',
        titleEn: 'Domain Separation & Isolated Storage for fit.vz.gay & health.vz.gay',
        detailId:
          'Memisahkan data kebugaran fit.vz.gay dan data kesehatan health.vz.gay dalam ruang penyimpanan terisolasi dengan akselerasi cache berita dan cuaca.',
        detailEn:
          'Separated fit.vz.gay fitness records and health.vz.gay wellness records into isolated storage partitions with news and weather caching.',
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
