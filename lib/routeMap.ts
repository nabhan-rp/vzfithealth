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
      'Standar Kemenkes Asia-Pasifik & WHO dengan estimasi BMR, TDEE, dan target hidrasi harian. Terbuka untuk tamu dan otomatis tertaut saat login.',
    descEn:
      'Asia-Pacific/Kemenkes & WHO BMI standards with BMR, TDEE, and dynamic hydration targets. Open to guests and auto-bound on sign-in.',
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
    id: 'mental',
    path: '/mental',
    labelId: 'Mental',
    labelEn: 'Mental',
    titleId: 'Ruang Kesehatan Mental, Napas & Skrining',
    titleEn: 'Mental Wellness, Breathing & Self-Screening',
    descId:
      'Latihan pernapasan terpandu (Box 4-4-4-4, 4-7-8, 4-6), Grounding 5-4-3-2-1, serta skrining mandiri PHQ-9 dan GAD-7 non-diagnostik. Terbuka untuk tamu dan otomatis tertaut saat login.',
    descEn:
      'Guided breathing (Box 4-4-4-4, 4-7-8, 4-6), 5-4-3-2-1 Grounding, and non-diagnostic PHQ-9 & GAD-7 self-screenings. Open to guests and auto-linked on sign-in.',
    portal: 'health',
  },
  {
    id: 'checkin',
    path: '/checkin',
    labelId: 'Check-in',
    labelEn: 'Check-in',
    titleId: 'Check-in Fisik & Jurnal Emosi Harian',
    titleEn: 'Daily Physical Check-in & Emotion Journal',
    descId:
      'Rekam tidur, hidrasi, denyut nadi istirahat, tag emosi, pemicu stres, afirmasi harian, dan kebiasaan perawatan fisik-mental. Bebas dipakai tamu lokal.',
    descEn:
      'Log sleep, hydration, resting heart rate, emotion tags, stress triggers, daily affirmations, and physical-mental care habits. Open to guests locally.',
    portal: 'health',
  },
  {
    id: 'recovery',
    path: '/recovery',
    labelId: 'Pemulihan',
    labelEn: 'Recovery',
    titleId: 'Linimasa Pemulihan & Ruang Curhat Anonim',
    titleEn: 'Recovery Timeline & Anonymous Support Space',
    descId:
      'Ruang aman kronologis untuk berbagi pemulihan fisik, kecemasan, burnout, dan curhat kesehatan mental dengan pintasan mode anonim serta catatan sensitif.',
    descEn:
      'Safe chronological space to share physical rehab, anxiety, burnout, and mental health reflections with 1-click anonymous mode and optional content notes.',
    portal: 'health',
  },
  {
    id: 'feeds',
    path: '/feeds',
    labelId: 'Berita',
    labelEn: 'Feeds',
    titleId: 'Berita RSS Kesehatan Fisik & Jiwa Resmi',
    titleEn: 'Official Physical & Mental Health RSS Feeds',
    descId:
      'Umpan langsung terverifikasi dari Kementerian Kesehatan RI, Antara Kesehatan, WHO, NIMH Kesehatan Jiwa, NIH MedlinePlus, dan CDC.',
    descEn:
      'Verified live bulletins aggregated directly from Kemenkes RI, Antara Health, WHO, NIMH Mental Health, NIH MedlinePlus, and CDC.',
    portal: 'health',
  },
  {
    id: 'directory',
    path: '/directory',
    labelId: 'Direktori',
    labelEn: 'Directory',
    titleId: 'Direktori Krisis Psikologis & Darurat Medis',
    titleEn: 'Psychological Crisis & Medical Emergency Directory',
    descId:
      'Akses cepat konseling jiwa Kemenkes (healing119.id 119 ext. 8), SEJIWA/HIMPSI, Into The Light, SAPA 129, PSC 119, 112 Nasional, dan BPJS 165.',
    descEn:
      'Quick access to Kemenkes mental health counseling (healing119.id 119 ext. 8), SEJIWA/HIMPSI, Into The Light, SAPA 129, PSC 119, 112, and BPJS 165.',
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
    normalized === '/mental' ||
    normalized.startsWith('/mental/') ||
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
