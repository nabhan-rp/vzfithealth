import type {
  BmiLogEntry,
  DailyWellnessCheckin,
  FitnessConnector,
  LoggedMeal,
  MentalScreeningRecord,
  MindfulnessSessionLog,
  NusantaraMealItem,
  OfficialHotlineItem,
  RecoveryTimelinePost,
  SportsTimelinePost,
  WorkoutEntry,
} from './types';

// Production-empty user & community collections (aligned with green.vz.gay/community)
export const SEED_BMI_HISTORY: BmiLogEntry[] = [];
export const SEED_WORKOUTS: WorkoutEntry[] = [];
export const SEED_LOGGED_MEALS: LoggedMeal[] = [];
export const SEED_SPORTS_TIMELINE: SportsTimelinePost[] = [];
export const SEED_RECOVERY_TIMELINE: RecoveryTimelinePost[] = [];
export const SEED_WELLNESS_CHECKINS: DailyWellnessCheckin[] = [];
export const SEED_MENTAL_SCREENINGS: MentalScreeningRecord[] = [];
export const SEED_MINDFULNESS_SESSIONS: MindfulnessSessionLog[] = [];

// Available integration definitions (all start disconnected in production)
export const SEED_CONNECTORS: FitnessConnector[] = [
  {
    id: 'strava',
    name: 'Strava',
    protocol: 'OAuth 2.0 + Webhook / GPX',
    capabilities: ['Lari & Sepeda', 'Split Pace', 'Elevasi'],
    connected: false,
    lastSyncedAt: null,
    syncedActivitiesCount: 0,
    oauthReadyEnvVar: 'STRAVA_CLIENT_ID',
  },
  {
    id: 'google_fit',
    name: 'Google Fit / Health Connect',
    protocol: 'Android Health Connect & OAuth 2.0',
    capabilities: ['Langkah Harian', 'Detak Jantung', 'Tidur'],
    connected: false,
    lastSyncedAt: null,
    syncedActivitiesCount: 0,
    oauthReadyEnvVar: 'GOOGLE_FIT_CLIENT_ID',
  },
  {
    id: 'garmin',
    name: 'Garmin Connect',
    protocol: 'Garmin Health API / FIT & GPX',
    capabilities: ['VO2 Max', 'HRV', 'GPS Multisport'],
    connected: false,
    lastSyncedAt: null,
    syncedActivitiesCount: 0,
    oauthReadyEnvVar: 'GARMIN_CONSUMER_KEY',
  },
  {
    id: 'apple_health',
    name: 'Apple Health',
    protocol: 'Export XML / GPX Local Importer',
    capabilities: ['Active Energy', 'Workouts', 'Resting HR'],
    connected: false,
    lastSyncedAt: null,
    syncedActivitiesCount: 0,
    oauthReadyEnvVar: 'APPLE_HEALTH_LOCAL_IMPORT',
  },
  {
    id: 'fitbit',
    name: 'Fitbit Web API',
    protocol: 'OAuth 2.0 PKCE',
    capabilities: ['Active Zone Minutes', 'Sleep Stage', 'SpO2'],
    connected: false,
    lastSyncedAt: null,
    syncedActivitiesCount: 0,
    oauthReadyEnvVar: 'FITBIT_CLIENT_ID',
  },
  {
    id: 'vz_green',
    name: 'VZ Green (green.vz.gay)',
    protocol: 'VZ Ecosystem Bridge',
    capabilities: ['Bike-to-Work CO2e', 'AQI & PM2.5', 'Emisi Diet'],
    connected: false,
    lastSyncedAt: null,
    syncedActivitiesCount: 0,
    oauthReadyEnvVar: 'VZ_GREEN_URL',
  },
];

// Reference nutrition catalog (static domain reference data, not demo user logs)
export const NUSANTARA_MEAL_CATALOG: NusantaraMealItem[] = [
  {
    id: 'meal-oat-pisang',
    nameId: 'Oatmeal Hangat + Pisang & Chia',
    nameEn: 'Warm Oatmeal + Banana & Chia',
    serving: '1 mangkuk (320 g)',
    caloriesKcal: 340,
    proteinG: 12,
    carbsG: 56,
    fatG: 8,
    carbonKgCo2e: 0.34,
    mealTime: 'breakfast',
  },
  {
    id: 'meal-nasi-merah-ayam',
    nameId: 'Nasi Merah + Dada Ayam Bakar + Lalapan',
    nameEn: 'Brown Rice + Grilled Chicken Breast + Greens',
    serving: '1 porsi (380 g)',
    caloriesKcal: 485,
    proteinG: 39,
    carbsG: 54,
    fatG: 11,
    carbonKgCo2e: 1.05,
    mealTime: 'lunch',
  },
  {
    id: 'meal-tempe-sayur-asem',
    nameId: 'Tempe Bacem Panggang + Sayur Asem + Nasi',
    nameEn: 'Grilled Tempe + Tamarind Veg Soup + Rice',
    serving: '1 porsi (360 g)',
    caloriesKcal: 410,
    proteinG: 21,
    carbsG: 58,
    fatG: 10,
    carbonKgCo2e: 0.42,
    mealTime: 'lunch',
  },
  {
    id: 'meal-ikan-kembung',
    nameId: 'Ikan Kembung Bakar + Tumis Kangkung + Nasi',
    nameEn: 'Grilled Mackerel + Stir-fried Water Spinach',
    serving: '1 porsi (350 g)',
    caloriesKcal: 445,
    proteinG: 34,
    carbsG: 46,
    fatG: 13,
    carbonKgCo2e: 0.68,
    mealTime: 'dinner',
  },
  {
    id: 'meal-gado-gado',
    nameId: 'Gado-Gado Sayur + Telur Rebus (Bumbu Tipis)',
    nameEn: 'Indonesian Steamed Veggies + Boiled Egg',
    serving: '1 porsi (310 g)',
    caloriesKcal: 365,
    proteinG: 18,
    carbsG: 34,
    fatG: 17,
    carbonKgCo2e: 0.48,
    mealTime: 'dinner',
  },
  {
    id: 'meal-telur-ubi',
    nameId: 'Ubi Cilembu Kukus + 2 Telur Rebus',
    nameEn: 'Steamed Sweet Potato + 2 Boiled Eggs',
    serving: '1 paket snack (240 g)',
    caloriesKcal: 295,
    proteinG: 15,
    carbsG: 38,
    fatG: 10,
    carbonKgCo2e: 0.36,
    mealTime: 'snack',
  },
];

// Official Indonesian psychological counseling, crisis & medical emergency hotlines
export const OFFICIAL_HEALTH_HOTLINES: OfficialHotlineItem[] = [
  {
    id: 'healing-119',
    category: 'psychological',
    nameId: 'Layanan Kesehatan Jiwa Kemenkes (healing119.id)',
    nameEn: 'Kemenkes Mental Health Hotline (healing119.id)',
    phone: '119 (ext. 8)',
    telHref: 'tel:119',
    hoursId: '24 Jam · Konseling Gratis Kemenkes RI',
    hoursEn: '24/7 · Free Official Kemenkes Counseling',
    descId:
      'Layanan konseling psikologis awal, pencegahan krisis bunuh diri, dan rujukan kesehatan jiwa resmi Kementerian Kesehatan RI.',
    descEn:
      'Official initial psychological counseling, suicide crisis prevention, and mental health referral service by Kemenkes RI.',
    url: 'https://healing119.id/',
  },
  {
    id: 'sejiwa-himpsi',
    category: 'psychological',
    nameId: 'Layanan Konseling Psikologi SEJIWA & HIMPSI',
    nameEn: 'SEJIWA & HIMPSI Psychological Counseling Directory',
    phone: '119 (ext. 8)',
    telHref: 'tel:119',
    hoursId: 'Direktori Psikolog Klinis Berlisensi',
    hoursEn: 'Licensed Clinical Psychologist Directory',
    descId:
      'Rujukan psikolog klinis Himpunan Psikologi Indonesia (HIMPSI) untuk pendampingan kecemasan, depresi, trauma, dan kesehatan mental keluarga.',
    descEn:
      'Indonesian Psychological Association (HIMPSI) directory for licensed clinical support with anxiety, depression, trauma, and family counseling.',
    url: 'https://himpsi.or.id/',
  },
  {
    id: 'into-the-light',
    category: 'psychological',
    nameId: 'Into The Light Indonesia',
    nameEn: 'Into The Light Indonesia',
    phone: 'Portal Edukasi & Rujukan',
    hoursId: 'Panduan Krisis & Daftar Layanan Terdekat',
    hoursEn: 'Crisis Guides & Local Support Finder',
    descId:
      'Komunitas berbasis bukti untuk edukasi kesehatan jiwa, panduan mendampingi teman dalam krisis, serta direktori layanan konseling terjangkau di Indonesia.',
    descEn:
      'Evidence-based Indonesian initiative offering mental health literacy, crisis support guides, and an affordable counseling directory.',
    url: 'https://www.intothelightid.org/tentang-bunuh-diri/layanan-konseling/',
  },
  {
    id: 'sapa-129',
    category: 'psychological',
    nameId: 'Layanan Sahabat Perempuan & Anak (SAPA 129)',
    nameEn: 'Women & Child Support Hotline (SAPA 129)',
    phone: '129 / WA 08111-129-129',
    telHref: 'tel:129',
    hoursId: '24 Jam · KemenPPPA RI',
    hoursEn: '24/7 · Ministry of Women Empowerment & Child Protection',
    descId:
      'Pendampingan psikologis, pelaporan kekerasan, dan perlindungan aman bagi perempuan, anak, serta keluarga di seluruh Indonesia.',
    descEn:
      'Psychological assistance, safe reporting, and protection services for women, children, and families across Indonesia.',
    url: 'https://www.kemenpppa.go.id/',
  },
  {
    id: 'psc-119',
    category: 'medical',
    nameId: 'PSC 119 Kemenkes RI',
    nameEn: 'PSC 119 Ministry of Health Emergency',
    phone: '119 (ext. 9)',
    telHref: 'tel:119',
    hoursId: '24 Jam · Ambulans & Gawat Darurat',
    hoursEn: '24/7 · Ambulance & Medical Dispatch',
    descId:
      'Layanan kegawatdaruratan medis 24 jam & koordinasi ambulans darurat Kementerian Kesehatan RI.',
    descEn:
      '24/7 national medical emergency dispatch and ambulance coordination by Kemenkes RI.',
    url: 'https://kemkes.go.id/',
  },
  {
    id: 'darurat-112',
    category: 'medical',
    nameId: 'Panggilan Darurat Nasional 112',
    nameEn: 'Indonesia National Emergency 112',
    phone: '112',
    telHref: 'tel:112',
    hoursId: '24 Jam · Bebas Pulsa Nasional',
    hoursEn: '24/7 · Toll-Free National Dispatch',
    descId:
      'Nomor darurat terpadu bebas pulsa untuk kejadian medis mendesak, kecelakaan, kebakaran, dan penyelamatan.',
    descEn:
      'Toll-free unified emergency hotline for urgent medical incidents, accidents, fire, and rescue response.',
    url: 'https://layanan112.komdigi.go.id/',
  },
  {
    id: 'bpjs-165',
    category: 'medical',
    nameId: 'BPJS Kesehatan Care Center (termasuk Poli Jiwa)',
    nameEn: 'BPJS Kesehatan Care Center (incl. Mental Care)',
    phone: '165',
    telHref: 'tel:165',
    hoursId: '24 Jam · Informasi Faskes & Rujukan JKN',
    hoursEn: '24/7 · Primary Care & JKN Referral Info',
    descId:
      'Informasi kepesertaan JKN, faskes tingkat pertama (Puskesmas), serta rujukan layanan medis fisik maupun Poli Jiwa / psikiatri yang ditanggung BPJS.',
    descEn:
      'JKN coverage guidance, primary clinic lookup, and referral details for both physical care and BPJS-covered psychiatric / mental health clinics.',
    url: 'https://www.bpjs-kesehatan.go.id/',
  },
];

// Built-in GPX parser test track (used only when user explicitly clicks "Load Sample GPX Track" or unit tests)
export const SAMPLE_GPX_TRACK = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="VZ Fit Sample Track">
  <trk>
    <name>Senayan Sunrise 5K Loop</name>
    <trkseg>
      <trkpt lat="-6.2185" lon="106.8019"><ele>12</ele><time>2026-12-05T05:30:00Z</time></trkpt>
      <trkpt lat="-6.2145" lon="106.8048"><ele>16</ele><time>2026-12-05T05:35:00Z</time></trkpt>
      <trkpt lat="-6.2102" lon="106.8075"><ele>22</ele><time>2026-12-05T05:41:00Z</time></trkpt>
      <trkpt lat="-6.2136" lon="106.8124"><ele>19</ele><time>2026-12-05T05:47:00Z</time></trkpt>
      <trkpt lat="-6.2192" lon="106.8110"><ele>26</ele><time>2026-12-05T05:53:00Z</time></trkpt>
      <trkpt lat="-6.2220" lon="106.8054"><ele>21</ele><time>2026-12-05T05:58:00Z</time></trkpt>
      <trkpt lat="-6.2186" lon="106.8020"><ele>13</ele><time>2026-12-05T06:01:00Z</time></trkpt>
    </trkseg>
  </trk>
</gpx>`;
