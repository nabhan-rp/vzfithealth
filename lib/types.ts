export type PortalService = 'fit' | 'health';
export type PortalHost = 'fit.vz.gay' | 'health.vz.gay';
export type Language = 'id' | 'en';
export type ThemeMode = 'light' | 'dark';

export type BmiStandard = 'asia_pacific' | 'who_global';
export type BiologicalSex = 'male' | 'female';
export type ActivityMultiplierKey = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';

export type BmiCategoryCode =
  | 'underweight'
  | 'normal'
  | 'overweight'
  | 'obese_1'
  | 'obese_2';

export interface BmiLogEntry {
  id: string;
  recordedAt: string; // ISO date or YYYY-MM-DD
  weightKg: number;
  heightCm: number;
  bmi: number;
  standard: BmiStandard;
  category: BmiCategoryCode;
  waistCm?: number;
  note?: string;
}

export type WorkoutCategory =
  | 'running'
  | 'cycling'
  | 'strength'
  | 'hiit'
  | 'swimming'
  | 'yoga'
  | 'walking';

export type WorkoutIntensity = 'light' | 'moderate' | 'vigorous';

export interface WorkoutEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: WorkoutCategory;
  durationMin: number;
  distanceKm?: number;
  elevationM?: number;
  intensity: WorkoutIntensity;
  caloriesKcal: number;
  avgHeartRate?: number;
  source: 'manual' | 'timer' | 'gpx_import' | 'strava' | 'google_fit' | 'garmin' | 'apple_health' | 'vz_green';
  notes?: string;
}

export type ConnectorId =
  | 'strava'
  | 'google_fit'
  | 'garmin'
  | 'apple_health'
  | 'fitbit'
  | 'vz_green';

export interface ConnectorSecretFieldSpec {
  key: string;
  labelId: string;
  labelEn: string;
  placeholder: string;
  required: boolean;
  isSecret: boolean;
  helperId: string;
  helperEn: string;
}

export interface MaskedConnectorSecretItem {
  varKey: string;
  maskedPreview: string;
  updatedAt: string;
  algorithm: 'AES-256-GCM';
}

export interface ConnectorVaultSummary {
  providerId: ConnectorId;
  name: string;
  protocol: string;
  capabilities: string[];
  connected: boolean;
  lastSyncedAt: string | null;
  syncedActivitiesCount: number;
  lastSyncStatus?: 'ok' | 'error' | null;
  lastSyncMessage?: string | null;
  configuredVars: MaskedConnectorSecretItem[];
}

export interface FitnessConnector {
  id: ConnectorId;
  name: string;
  protocol: string;
  capabilities: string[];
  connected: boolean;
  lastSyncedAt: string | null;
  syncedActivitiesCount: number;
  oauthReadyEnvVar: string;
  configuredVars?: MaskedConnectorSecretItem[];
  lastSyncStatus?: 'ok' | 'error' | null;
  lastSyncMessage?: string | null;
}

export interface NusantaraMealItem {
  id: string;
  nameId: string;
  nameEn: string;
  serving: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  carbonKgCo2e: number;
  mealTime: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface LoggedMeal {
  id: string;
  mealId: string;
  nameId: string;
  nameEn: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  carbonKgCo2e: number;
  loggedAt: string;
}

export type AirQualityLevel =
  | 'good'
  | 'moderate'
  | 'unhealthy_sensitive'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous';

export type OutdoorReadinessLevel = 'optimal' | 'caution' | 'indoor_recommended';

export interface EnvironmentReadinessData {
  fetchedAt: string;
  sourceMode: 'live_open_meteo' | 'cached_fallback';
  cityId: string;
  cityName: string;
  province: string;
  lat: number;
  lon: number;
  airQuality: {
    usAqi: number;
    pm25: number;
    pm10: number;
    ozone: number;
    co2Ppm: number;
    level: AirQualityLevel;
  };
  weather: {
    temperatureC: number;
    humidityPct: number;
    windSpeedKmh: number;
    uvIndex: number;
  };
  readiness: {
    level: OutdoorReadinessLevel;
    score: number;
    hydrationBonusMl: number;
    fitAdviceId: string;
    fitAdviceEn: string;
    healthAdvisoryId: string;
    healthAdvisoryEn: string;
  };
  hourlyAqi: Array<{ hour: string; aqi: number; tempC: number }>;
}

export type HealthFeedScope = 'national_gov' | 'global_authority' | 'medical_research';

export interface HealthFeedItem {
  id: string;
  sourceId: string;
  sourceName: string;
  scope: HealthFeedScope;
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
  category: string;
}

export interface HealthFeedSourceStatus {
  id: string;
  name: string;
  scope: HealthFeedScope;
  portalUrl: string;
  status: 'live' | 'fallback';
  count: number;
}

export interface HealthFeedsPayload {
  fetchedAt: string;
  items: HealthFeedItem[];
  sources: HealthFeedSourceStatus[];
}

export interface TimelineReply {
  id: string;
  authorName: string;
  isAnonymous?: boolean;
  body: string;
  createdAt: string;
}

export interface SportsTimelinePost {
  id: string;
  authorName: string;
  authorHandle: string;
  topic: 'running' | 'strength' | 'cycling' | 'nutrition' | 'milestone';
  body: string;
  metricSummary?: string;
  createdAt: string;
  cheers: number;
  cheeredByMe?: boolean;
  replies: TimelineReply[];
}

export type RecoveryTopic =
  | 'injury_rehab'
  | 'mental_wellness'
  | 'post_illness'
  | 'healthy_habits'
  | 'general_support';

export type RecoveryMood = 'improving' | 'steady' | 'need_support' | 'milestone';

export interface RecoveryTimelinePost {
  id: string;
  authorName: string;
  isAnonymous: boolean;
  topic: RecoveryTopic;
  mood: RecoveryMood;
  milestoneLabel?: string;
  body: string;
  createdAt: string;
  encouragements: {
    semangat: number;
    peluk: number;
    bangga: number;
  };
  myReactions?: Array<'semangat' | 'peluk' | 'bangga'>;
  replies: TimelineReply[];
}

export interface DailyWellnessCheckin {
  id: string;
  date: string;
  sleepHours: number;
  waterGlasses: number;
  restingHrBpm: number;
  moodScore: 1 | 2 | 3 | 4 | 5;
  stressLevel: 1 | 2 | 3 | 4 | 5;
  rehabChecklist: {
    mobilityStretch: boolean;
    medicationOrSupplements: boolean;
    screenFreeWindDown: boolean;
    sunlightWalk: boolean;
  };
  note: string;
}
