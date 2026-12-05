import type { PortalService } from './types';

export interface PortalNavRoute {
  id: string;
  path: string;
  labelId: string;
  labelEn: string;
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
  portal: PortalService;
}

export const FIT_MODULE_ROUTES: PortalNavRoute[] = [
  {
    id: 'bmi',
    path: '/bmi',
    labelId: 'BMI & Tubuh',
    labelEn: 'BMI & Body',
    titleId: 'Kalkulator BMI / IMT & Metabolisme',
    titleEn: 'BMI / IMT & Metabolic Calculator',
    descId:
      'Standar Kemenkes Asia-Pasifik & WHO dengan estimasi BMR, TDEE, dan target hidrasi harian. Terbuka untuk tamu (IndexedDB) dan otomatis tertaut saat login.',
    descEn:
      'Asia-Pacific/Kemenkes & WHO BMI standards with BMR, TDEE, and dynamic hydration targets. Open to guests (IndexedDB) and auto-bound on sign-in.',
    portal: 'fit',
  },
  {
    id: 'workouts',
    path: '/workouts',
    labelId: 'Latihan',
    labelEn: 'Workouts',
    titleId: 'Log Workout Harian & Timer Interval',
    titleEn: 'Daily Workout Log & Interval Timer',
    descId:
      'Catat sesi lari, sepeda, latihan beban, HIIT, hingga renang dengan kalibrasi kalori MET dan stopwatch interval langsung.',
    descEn:
      'Track running, cycling, strength, HIIT, and swimming sessions with MET calorie calibration and a live interval stopwatch.',
    portal: 'fit',
  },
  {
    id: 'connectors',
    path: '/connectors',
    labelId: 'Konektor',
    labelEn: 'Connectors',
    titleId: 'Konektor Wearable, Impor GPX & Nutrisi',
    titleEn: 'Wearable Connectors, GPX Import & Nutrition',
    descId:
      'Hubungkan Strava, Google Fit, Garmin, unggah rute .gpx dengan perhitungan jarak Haversine, dan pantau makronutrisi serta jejak karbon pangan Nusantara.',
    descEn:
      'Link Strava, Google Fit, and Garmin, import .gpx routes with real Haversine distance math, and track Nusantara macros plus meal carbon footprint.',
    portal: 'fit',
  },
  {
    id: 'community',
    path: '/community',
    labelId: 'Komunitas',
    labelEn: 'Community',
    titleId: 'Linimasa Komunitas Olahraga VZ Fit',
    titleEn: 'VZ Fit Sports Community Timeline',
    descId:
      'Linimasa kronologis terbuka untuk berbagi catatan lari, progres IMT, rute bersepeda, dan apresiasi antar pengguna fit.vz.gay.',
    descEn:
      'Open chronological feed to share run splits, BMI progress, cycling routes, and peer encouragement across fit.vz.gay.',
    portal: 'fit',
  },
];

export const HEALTH_MODULE_ROUTES: PortalNavRoute[] = [
  {
    id: 'feeds',
    path: '/feeds',
    labelId: 'Berita RSS',
    labelEn: 'Health RSS',
    titleId: 'Agregasi Berita RSS Kesehatan Resmi',
    titleEn: 'Official Health RSS News Aggregator',
    descId:
      'Umpan langsung terverifikasi dari Kementerian Kesehatan RI, Antara Kesehatan, WHO, NIH MedlinePlus, dan CDC.',
    descEn:
      'Verified live bulletins aggregated directly from Kemenkes RI, Antara Health, WHO, NIH MedlinePlus, and CDC.',
    portal: 'health',
  },
  {
    id: 'recovery',
    path: '/recovery',
    labelId: 'Pemulihan',
    labelEn: 'Recovery',
    titleId: 'Linimasa Komunitas Pemulihan',
    titleEn: 'Peer Recovery Support Timeline',
    descId:
      'Ruang aman kronologis untuk berbagi progres pemulihan cedera, kesehatan mental, dan saling menguatkan dengan opsi kirim anonim.',
    descEn:
      'Supportive chronological space to share injury rehab, mental wellness progress, and peer encouragement with optional anonymous posting.',
    portal: 'health',
  },
  {
    id: 'checkin',
    path: '/checkin',
    labelId: 'Check-in',
    labelEn: 'Check-in',
    titleId: 'Check-in Harian Tidur, Hidrasi & Pemulihan',
    titleEn: 'Daily Sleep, Hydration & Recovery Check-in',
    descId:
      'Rekam durasi tidur, asupan air, denyut nadi istirahat, suasana hati, tingkat stres, dan daftar kebiasaan pemulihan harian Anda.',
    descEn:
      'Log daily sleep hours, hydration, resting heart rate, mood, stress level, and personal recovery habits.',
    portal: 'health',
  },
  {
    id: 'directory',
    path: '/directory',
    labelId: 'Direktori',
    labelEn: 'Directory',
    titleId: 'Direktori Layanan & Kontak Kesehatan Resmi',
    titleEn: 'Official Health & Emergency Hotline Directory',
    descId:
      'Akses cepat layanan kegawatdaruratan medis, konseling kesehatan jiwa Kemenkes, BPJS Care Center 165, dan informasi keselamatan medis.',
    descEn:
      'Quick access to Indonesian emergency medical hotlines, Kemenkes mental health counseling, BPJS Care Center 165, and medical safety guidance.',
    portal: 'health',
  },
];

export function getModuleRoutesForPortal(portal: PortalService): PortalNavRoute[] {
  return portal === 'health' ? HEALTH_MODULE_ROUTES : FIT_MODULE_ROUTES;
}

export function inferPortalFromPathname(pathname: string | null | undefined): PortalService | null {
  const normalized = (pathname ?? '').trim().toLowerCase();
  if (!normalized || normalized === '/') return null;

  if (
    normalized === '/health' ||
    normalized.startsWith('/health/') ||
    normalized === '/feeds' ||
    normalized.startsWith('/feeds/') ||
    normalized === '/recovery' ||
    normalized.startsWith('/recovery/') ||
    normalized === '/checkin' ||
    normalized.startsWith('/checkin/') ||
    normalized === '/directory' ||
    normalized.startsWith('/directory/')
  ) {
    return 'health';
  }

  if (
    normalized === '/fit' ||
    normalized.startsWith('/fit/') ||
    normalized === '/bmi' ||
    normalized.startsWith('/bmi/') ||
    normalized === '/workouts' ||
    normalized.startsWith('/workouts/') ||
    normalized === '/connectors' ||
    normalized.startsWith('/connectors/') ||
    normalized === '/community' ||
    normalized.startsWith('/community/')
  ) {
    return 'fit';
  }

  return null;
}

export function getPortalHomeHref(
  portal: PortalService,
  currentHostname?: string | null
): string {
  const host = (currentHostname ?? '').trim().toLowerCase();
  if (host === 'health.vz.gay' && portal === 'health') return '/';
  if (host === 'fit.vz.gay' && portal === 'fit') return '/';
  return portal === 'health' ? '/health' : '/';
}

export function isNavHrefActive(
  pathname: string,
  targetHref: string,
  portal: PortalService
): boolean {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const cleanTarget = targetHref.replace(/\/+$/, '') || '/';

  if (cleanTarget === '/' || cleanTarget === '/fit' || cleanTarget === '/health') {
    if (portal === 'fit') {
      return cleanPath === '/' || cleanPath === '/fit';
    }
    return cleanPath === '/' || cleanPath === '/health';
  }

  return cleanPath === cleanTarget || cleanPath.startsWith(`${cleanTarget}/`);
}

export function findRouteMetaByPath(pathname: string): PortalNavRoute | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const all = [...FIT_MODULE_ROUTES, ...HEALTH_MODULE_ROUTES];
  return all.find((r) => clean === r.path || clean.startsWith(`${r.path}/`)) ?? null;
}
