import type {
  ActivityMultiplierKey,
  AirQualityLevel,
  BiologicalSex,
  BmiCategoryCode,
  BmiStandard,
  EnvironmentReadinessData,
  LoggedMeal,
  OutdoorReadinessLevel,
  WorkoutCategory,
  WorkoutIntensity,
} from './types';

export interface BmiResult {
  bmi: number;
  category: BmiCategoryCode;
  healthyMinKg: number;
  healthyMaxKg: number;
  deltaToHealthyKg: number; // negative means lose, positive means gain, 0 means within range
}

const ACTIVITY_MULTIPLIERS: Record<ActivityMultiplierKey, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

const MET_TABLE: Record<WorkoutCategory, Record<WorkoutIntensity, number>> = {
  running: { light: 7.0, moderate: 9.8, vigorous: 12.3 },
  cycling: { light: 5.8, moderate: 8.0, vigorous: 10.5 },
  strength: { light: 3.5, moderate: 5.0, vigorous: 6.5 },
  hiit: { light: 6.5, moderate: 8.8, vigorous: 11.2 },
  swimming: { light: 5.8, moderate: 8.3, vigorous: 10.0 },
  yoga: { light: 2.5, moderate: 3.3, vigorous: 4.5 },
  walking: { light: 3.0, moderate: 4.3, vigorous: 5.5 },
};

export function classifyBmi(bmi: number, standard: BmiStandard): BmiCategoryCode {
  if (bmi < 18.5) return 'underweight';
  if (standard === 'asia_pacific') {
    if (bmi < 23.0) return 'normal';
    if (bmi < 25.0) return 'overweight';
    if (bmi < 30.0) return 'obese_1';
    return 'obese_2';
  }
  // WHO Global
  if (bmi < 25.0) return 'normal';
  if (bmi < 30.0) return 'overweight';
  if (bmi < 35.0) return 'obese_1';
  return 'obese_2';
}

export function calculateBmi(
  weightKg: number,
  heightCm: number,
  standard: BmiStandard = 'asia_pacific'
): BmiResult {
  const safeWeight = Math.max(20, Math.min(350, weightKg));
  const safeHeightCm = Math.max(100, Math.min(240, heightCm));
  const heightM = safeHeightCm / 100;
  const rawBmi = safeWeight / (heightM * heightM);
  const bmi = Math.round(rawBmi * 10) / 10;

  const upperNormal = standard === 'asia_pacific' ? 22.9 : 24.9;
  const healthyMinKg = Math.round(18.5 * heightM * heightM * 10) / 10;
  const healthyMaxKg = Math.round(upperNormal * heightM * heightM * 10) / 10;

  let deltaToHealthyKg = 0;
  if (safeWeight < healthyMinKg) {
    deltaToHealthyKg = Math.round((healthyMinKg - safeWeight) * 10) / 10;
  } else if (safeWeight > healthyMaxKg) {
    deltaToHealthyKg = Math.round((healthyMaxKg - safeWeight) * 10) / 10;
  }

  return {
    bmi,
    category: classifyBmi(bmi, standard),
    healthyMinKg,
    healthyMaxKg,
    deltaToHealthyKg,
  };
}

/**
 * Mifflin-St Jeor Basal Metabolic Rate (kcal/day)
 */
export function calculateBmr(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  sex: BiologicalSex
): number {
  const safeAge = Math.max(14, Math.min(100, ageYears));
  const base = 10 * weightKg + 6.25 * heightCm - 5 * safeAge;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

export function calculateTdee(bmr: number, activity: ActivityMultiplierKey): number {
  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activity] ?? 1.55));
}

/**
 * Calculates daily hydration target in mL factoring body weight, workout duration,
 * and ambient temperature/humidity bonus from Open-Meteo environmental data.
 */
export function calculateDailyHydrationMl(
  weightKg: number,
  workoutMinutesToday: number,
  ambientTempC = 28,
  humidityPct = 70
): number {
  const baseline = Math.round(weightKg * 35);
  const exerciseBonus = Math.round(Math.max(0, workoutMinutesToday) * 12);
  let heatBonus = 0;
  if (ambientTempC >= 32 || (ambientTempC >= 29 && humidityPct >= 75)) {
    heatBonus = 450;
  } else if (ambientTempC >= 28) {
    heatBonus = 250;
  }
  return Math.min(6000, Math.max(1500, baseline + exerciseBonus + heatBonus));
}

/**
 * MET-calibrated calorie burn calculation.
 */
export function calculateWorkoutCalories(
  category: WorkoutCategory,
  intensity: WorkoutIntensity,
  durationMin: number,
  weightKg: number
): number {
  const met = MET_TABLE[category]?.[intensity] ?? 5.0;
  const safeDuration = Math.max(1, durationMin);
  const safeWeight = Math.max(30, weightKg);
  return Math.round(met * safeWeight * (safeDuration / 60));
}

/**
 * Computes running/cycling pace string (mm:ss /km) and speed (km/h).
 */
export function calculatePaceMetrics(
  durationMin: number,
  distanceKm: number | undefined
): { paceMinPerKm: string | null; speedKmh: number | null } {
  if (!distanceKm || distanceKm <= 0 || durationMin <= 0) {
    return { paceMinPerKm: null, speedKmh: null };
  }
  const paceDecimal = durationMin / distanceKm;
  const wholeMin = Math.floor(paceDecimal);
  const seconds = Math.round((paceDecimal - wholeMin) * 60);
  const adjMin = seconds === 60 ? wholeMin + 1 : wholeMin;
  const adjSec = seconds === 60 ? 0 : seconds;
  const paceMinPerKm = `${adjMin}:${String(adjSec).padStart(2, '0')} /km`;
  const speedKmh = Math.round((distanceKm / (durationMin / 60)) * 10) / 10;
  return { paceMinPerKm, speedKmh };
}

export interface ParsedGpxSummary {
  trackName: string;
  pointCount: number;
  distanceKm: number;
  elevationGainM: number;
  durationMin: number;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Parses real GPX XML trackpoints (<trkpt lat="..." lon="...">) to compute accurate distance,
 * elevation gain, and elapsed duration without external XML dependencies.
 */
export function parseGpxXml(xmlContent: string): ParsedGpxSummary | null {
  if (!xmlContent || typeof xmlContent !== 'string') return null;

  const nameMatch = xmlContent.match(/<name[^>]*>([\s\S]*?)<\/name>/i);
  const trackName = nameMatch
    ? nameMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim()
    : 'Imported GPX Track';

  const trkptRegex =
    /<trkpt\b[^>]*\blat=["'](-?\d+(?:\.\d+)?)["'][^>]*\blon=["'](-?\d+(?:\.\d+)?)["'][^>]*>([\s\S]*?)<\/trkpt>/gi;

  const points: Array<{ lat: number; lon: number; ele?: number; timeMs?: number }> = [];
  let match: RegExpExecArray | null = trkptRegex.exec(xmlContent);
  while (match) {
    const lat = Number(match[1]);
    const lon = Number(match[2]);
    const inner = match[3] ?? '';
    const eleMatch = inner.match(/<ele[^>]*>(-?\d+(?:\.\d+)?)<\/ele>/i);
    const timeMatch = inner.match(/<time[^>]*>([^<]+)<\/time>/i);
    const timeMs = timeMatch ? Date.parse(timeMatch[1].trim()) : undefined;
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      points.push({
        lat,
        lon,
        ele: eleMatch ? Number(eleMatch[1]) : undefined,
        timeMs: timeMs && !Number.isNaN(timeMs) ? timeMs : undefined,
      });
    }
    match = trkptRegex.exec(xmlContent);
  }

  if (points.length < 2) return null;

  let distanceKm = 0;
  let elevationGainM = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    distanceKm += haversineKm(prev.lat, prev.lon, curr.lat, curr.lon);
    if (
      typeof prev.ele === 'number' &&
      typeof curr.ele === 'number' &&
      curr.ele > prev.ele
    ) {
      elevationGainM += curr.ele - prev.ele;
    }
  }

  const validTimes = points
    .map((p) => p.timeMs)
    .filter((t): t is number => typeof t === 'number');
  let durationMin = Math.max(5, Math.round(distanceKm * 6.2));
  if (validTimes.length >= 2) {
    const diffMs = validTimes[validTimes.length - 1] - validTimes[0];
    if (diffMs > 60_000) {
      durationMin = Math.round(diffMs / 60_000);
    }
  }

  return {
    trackName,
    pointCount: points.length,
    distanceKm: Math.round(distanceKm * 100) / 100,
    elevationGainM: Math.round(elevationGainM),
    durationMin,
  };
}

export function classifyUsAqi(aqi: number): AirQualityLevel {
  if (aqi <= 50) return 'good';
  if (aqi <= 100) return 'moderate';
  if (aqi <= 150) return 'unhealthy_sensitive';
  if (aqi <= 200) return 'unhealthy';
  if (aqi <= 300) return 'very_unhealthy';
  return 'hazardous';
}

/**
 * Evaluates Outdoor Workout Readiness & Respiratory Health Advisory from Open-Meteo metrics
 * (integrating VZ Green air quality intelligence into VZ Fit & VZ Health).
 */
export function evaluateOutdoorReadiness(input: {
  usAqi: number;
  pm25: number;
  temperatureC: number;
  humidityPct: number;
  uvIndex: number;
}): EnvironmentReadinessData['readiness'] {
  let score = 100;

  if (input.usAqi > 150) score -= 55;
  else if (input.usAqi > 100) score -= 35;
  else if (input.usAqi > 50) score -= 14;

  if (input.pm25 > 55) score -= 20;
  else if (input.pm25 > 35) score -= 12;

  if (input.temperatureC >= 34) score -= 20;
  else if (input.temperatureC >= 31) score -= 10;

  if (input.humidityPct >= 85 && input.temperatureC >= 29) score -= 10;
  if (input.uvIndex >= 8) score -= 10;
  else if (input.uvIndex >= 6) score -= 5;

  score = Math.max(10, Math.min(100, Math.round(score)));

  let level: OutdoorReadinessLevel = 'optimal';
  if (score < 50 || input.usAqi > 130) {
    level = 'indoor_recommended';
  } else if (score < 76 || input.usAqi > 75 || input.temperatureC >= 32) {
    level = 'caution';
  }

  const hydrationBonusMl =
    input.temperatureC >= 32 || (input.temperatureC >= 29 && input.humidityPct >= 75)
      ? 450
      : input.temperatureC >= 28
        ? 250
        : 0;

  if (level === 'optimal') {
    return {
      level,
      score,
      hydrationBonusMl,
      fitAdviceId:
        'Kualitas udara dan suhu mendukung lari tempo, bersepeda jarak menengah, atau latihan interval luar ruang.',
      fitAdviceEn:
        'Air quality and temperature support tempo runs, cycling, or outdoor interval sessions.',
      healthAdvisoryId:
        'Udara relatif bersih bagi saluran pernapasan; ideal untuk jalan pagi dan paparan cahaya matahari.',
      healthAdvisoryEn:
        'Clean air conditions for respiratory comfort; well suited for morning walks and sunlight exposure.',
    };
  }

  if (level === 'caution') {
    return {
      level,
      score,
      hydrationBonusMl,
      fitAdviceId:
        'Lakukan sesi luar ruang intensitas ringan–sedang pada pagi atau sore hari, dan tambah asupan cairan elektrolit.',
      fitAdviceEn:
        'Keep outdoor training light-to-moderate during early morning or late afternoon and increase hydration.',
      healthAdvisoryId:
        'Kelompok sensitif (asma/alergi) disarankan membatasi aktivitas berat di luar ruangan saat PM2.5 meningkat.',
      healthAdvisoryEn:
        'Sensitive respiratory groups should limit prolonged outdoor exertion while PM2.5 or heat is elevated.',
    };
  }

  return {
    level,
    score,
    hydrationBonusMl,
    fitAdviceId:
      'AQI atau indeks panas sedang tinggi — alihkan ke latihan dalam ruang (strength, yoga, treadmill) untuk menjaga paru-paru.',
    fitAdviceEn:
      'Elevated AQI or heat load — shift to indoor training (strength, yoga, treadmill) to protect respiratory recovery.',
    healthAdvisoryId:
      'Disarankan memakai masker filtrasi (KN95/KF94) saat keluar rumah dan menjaga ventilasi udara bersih di dalam ruangan.',
    healthAdvisoryEn:
      'Consider a filtered respirator outdoors and maintain clean indoor ventilation for respiratory safety.',
  };
}

export function summarizeMeals(meals: LoggedMeal[]): {
  totalKcal: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalCarbonKg: number;
} {
  return meals.reduce(
    (acc, item) => ({
      totalKcal: acc.totalKcal + item.caloriesKcal,
      totalProteinG: Math.round((acc.totalProteinG + item.proteinG) * 10) / 10,
      totalCarbsG: Math.round((acc.totalCarbsG + item.carbsG) * 10) / 10,
      totalFatG: Math.round((acc.totalFatG + item.fatG) * 10) / 10,
      totalCarbonKg: Math.round((acc.totalCarbonKg + item.carbonKgCo2e) * 100) / 100,
    }),
    {
      totalKcal: 0,
      totalProteinG: 0,
      totalCarbsG: 0,
      totalFatG: 0,
      totalCarbonKg: 0,
    }
  );
}

export interface FormattedStopwatch {
  main: string;
  ms: string;
  full: string;
}

/**
 * Formats an elapsed stopwatch duration in milliseconds as MM:SS.mmm (or HH:MM:SS.mmm).
 */
export function formatStopwatchMs(totalMs: number): FormattedStopwatch {
  const safeMs = Math.max(0, Math.floor(Number.isFinite(totalMs) ? totalMs : 0));
  const hrs = Math.floor(safeMs / 3_600_000);
  const mins = Math.floor((safeMs % 3_600_000) / 60_000);
  const secs = Math.floor((safeMs % 60_000) / 1000);
  const ms = safeMs % 1000;

  const main =
    hrs > 0
      ? `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const msStr = String(ms).padStart(3, '0');

  return {
    main,
    ms: msStr,
    full: `${main}.${msStr}`,
  };
}

