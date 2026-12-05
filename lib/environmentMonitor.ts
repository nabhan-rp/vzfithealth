import { classifyUsAqi, evaluateOutdoorReadiness } from './fitnessEngine';
import type { EnvironmentReadinessData } from './types';

export interface MonitoredCity {
  id: string;
  name: string;
  province: string;
  lat: number;
  lon: number;
  fallbackAqi: number;
  fallbackPm25: number;
  fallbackTempC: number;
  fallbackHumidity: number;
  fallbackUv: number;
}

export const MONITORED_CITIES: MonitoredCity[] = [
  {
    id: 'jakarta',
    name: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    lat: -6.1754,
    lon: 106.8272,
    fallbackAqi: 86,
    fallbackPm25: 28.4,
    fallbackTempC: 30.2,
    fallbackHumidity: 74,
    fallbackUv: 6.4,
  },
  {
    id: 'bandung',
    name: 'Bandung',
    province: 'Jawa Barat',
    lat: -6.9175,
    lon: 107.6191,
    fallbackAqi: 46,
    fallbackPm25: 11.2,
    fallbackTempC: 23.4,
    fallbackHumidity: 72,
    fallbackUv: 5.2,
  },
  {
    id: 'yogyakarta',
    name: 'Yogyakarta',
    province: 'DI Yogyakarta',
    lat: -7.7956,
    lon: 110.3695,
    fallbackAqi: 52,
    fallbackPm25: 13.8,
    fallbackTempC: 27.6,
    fallbackHumidity: 75,
    fallbackUv: 6.0,
  },
  {
    id: 'surabaya',
    name: 'Surabaya',
    province: 'Jawa Timur',
    lat: -7.2575,
    lon: 112.7521,
    fallbackAqi: 78,
    fallbackPm25: 24.5,
    fallbackTempC: 31.8,
    fallbackHumidity: 69,
    fallbackUv: 7.4,
  },
  {
    id: 'denpasar',
    name: 'Denpasar',
    province: 'Bali',
    lat: -8.65,
    lon: 115.2167,
    fallbackAqi: 38,
    fallbackPm25: 9.4,
    fallbackTempC: 28.5,
    fallbackHumidity: 76,
    fallbackUv: 7.1,
  },
  {
    id: 'semarang',
    name: 'Semarang',
    province: 'Jawa Tengah',
    lat: -6.9667,
    lon: 110.4167,
    fallbackAqi: 68,
    fallbackPm25: 19.8,
    fallbackTempC: 30.8,
    fallbackHumidity: 73,
    fallbackUv: 6.8,
  },
  {
    id: 'makassar',
    name: 'Makassar',
    province: 'Sulawesi Selatan',
    lat: -5.1477,
    lon: 119.4327,
    fallbackAqi: 44,
    fallbackPm25: 10.6,
    fallbackTempC: 29.4,
    fallbackHumidity: 74,
    fallbackUv: 6.9,
  },
  {
    id: 'medan',
    name: 'Medan',
    province: 'Sumatera Utara',
    lat: 3.5952,
    lon: 98.6722,
    fallbackAqi: 64,
    fallbackPm25: 18.2,
    fallbackTempC: 29.8,
    fallbackHumidity: 78,
    fallbackUv: 6.2,
  },
];

export function resolveMonitoredCity(cityId?: string | null): MonitoredCity {
  const normalized = (cityId ?? 'jakarta').trim().toLowerCase();
  return MONITORED_CITIES.find((c) => c.id === normalized) ?? MONITORED_CITIES[0];
}

interface OpenMeteoAirResponse {
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    ozone?: number;
    carbon_dioxide?: number;
    uv_index?: number;
  };
  hourly?: {
    time?: string[];
    us_aqi?: Array<number | null>;
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: Array<number | null>;
  };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4500): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'VZFitHealth-EnvMonitor/1.0 (+https://fit.vz.gay)',
        Accept: 'application/json',
      },
      next: { revalidate: 600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function buildFallbackEnvironment(city: MonitoredCity): EnvironmentReadinessData {
  const readiness = evaluateOutdoorReadiness({
    usAqi: city.fallbackAqi,
    pm25: city.fallbackPm25,
    temperatureC: city.fallbackTempC,
    humidityPct: city.fallbackHumidity,
    uvIndex: city.fallbackUv,
  });

  const hourlyAqi = [
    { hour: '06:00', aqi: Math.max(20, city.fallbackAqi - 16), tempC: Math.round((city.fallbackTempC - 4.2) * 10) / 10 },
    { hour: '09:00', aqi: Math.max(24, city.fallbackAqi - 8), tempC: Math.round((city.fallbackTempC - 1.5) * 10) / 10 },
    { hour: '12:00', aqi: city.fallbackAqi + 6, tempC: Math.round((city.fallbackTempC + 1.8) * 10) / 10 },
    { hour: '15:00', aqi: city.fallbackAqi + 4, tempC: Math.round((city.fallbackTempC + 1.2) * 10) / 10 },
    { hour: '18:00', aqi: Math.max(22, city.fallbackAqi - 4), tempC: Math.round((city.fallbackTempC - 1.8) * 10) / 10 },
    { hour: '21:00', aqi: Math.max(20, city.fallbackAqi - 10), tempC: Math.round((city.fallbackTempC - 3.1) * 10) / 10 },
  ];

  return {
    fetchedAt: new Date().toISOString(),
    sourceMode: 'cached_fallback',
    cityId: city.id,
    cityName: city.name,
    province: city.province,
    lat: city.lat,
    lon: city.lon,
    airQuality: {
      usAqi: city.fallbackAqi,
      pm25: city.fallbackPm25,
      pm10: Math.round(city.fallbackPm25 * 1.45 * 10) / 10,
      ozone: 58,
      co2Ppm: 428,
      level: classifyUsAqi(city.fallbackAqi),
    },
    weather: {
      temperatureC: city.fallbackTempC,
      humidityPct: city.fallbackHumidity,
      windSpeedKmh: 9.4,
      uvIndex: city.fallbackUv,
    },
    readiness,
    hourlyAqi,
  };
}

/**
 * Fetches live Open-Meteo Air Quality & Weather data (shared ecosystem pattern with green.vz.gay).
 */
export async function fetchOutdoorEnvironmentReadiness(
  cityId?: string | null
): Promise<EnvironmentReadinessData> {
  const city = resolveMonitoredCity(cityId);

  const airUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${city.lat}&longitude=${city.lon}` +
    `&current=us_aqi,pm2_5,pm10,ozone,carbon_dioxide,uv_index` +
    `&hourly=us_aqi&forecast_days=1&timezone=auto`;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${city.lat}&longitude=${city.lon}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m` +
    `&hourly=temperature_2m&forecast_days=1&timezone=auto`;

  const [air, weather] = await Promise.all([
    fetchJsonWithTimeout<OpenMeteoAirResponse>(airUrl),
    fetchJsonWithTimeout<OpenMeteoWeatherResponse>(weatherUrl),
  ]);

  if (!air?.current && !weather?.current) {
    return buildFallbackEnvironment(city);
  }

  const usAqi = Math.round(air?.current?.us_aqi ?? city.fallbackAqi);
  const pm25 = Math.round((air?.current?.pm2_5 ?? city.fallbackPm25) * 10) / 10;
  const pm10 = Math.round((air?.current?.pm10 ?? pm25 * 1.4) * 10) / 10;
  const ozone = Math.round(air?.current?.ozone ?? 54);
  const co2Ppm = Math.round(air?.current?.carbon_dioxide ?? 428);
  const uvIndex = Math.round((air?.current?.uv_index ?? city.fallbackUv) * 10) / 10;

  const temperatureC = Math.round((weather?.current?.temperature_2m ?? city.fallbackTempC) * 10) / 10;
  const humidityPct = Math.round(weather?.current?.relative_humidity_2m ?? city.fallbackHumidity);
  const windSpeedKmh = Math.round((weather?.current?.wind_speed_10m ?? 9.2) * 10) / 10;

  const readiness = evaluateOutdoorReadiness({
    usAqi,
    pm25,
    temperatureC,
    humidityPct,
    uvIndex,
  });

  const times = air?.hourly?.time ?? weather?.hourly?.time ?? [];
  const aqiSeries = air?.hourly?.us_aqi ?? [];
  const tempSeries = weather?.hourly?.temperature_2m ?? [];
  const sampleIndices = [6, 9, 12, 15, 18, 21];
  const hourlyAqi = sampleIndices
    .filter((idx) => idx < times.length)
    .map((idx) => ({
      hour: (times[idx] ?? '').slice(11, 16) || `${String(idx).padStart(2, '0')}:00`,
      aqi: Math.round(aqiSeries[idx] ?? usAqi),
      tempC: Math.round((tempSeries[idx] ?? temperatureC) * 10) / 10,
    }));

  return {
    fetchedAt: new Date().toISOString(),
    sourceMode: 'live_open_meteo',
    cityId: city.id,
    cityName: city.name,
    province: city.province,
    lat: city.lat,
    lon: city.lon,
    airQuality: {
      usAqi,
      pm25,
      pm10,
      ozone,
      co2Ppm,
      level: classifyUsAqi(usAqi),
    },
    weather: {
      temperatureC,
      humidityPct,
      windSpeedKmh,
      uvIndex,
    },
    readiness,
    hourlyAqi: hourlyAqi.length > 0 ? hourlyAqi : buildFallbackEnvironment(city).hourlyAqi,
  };
}
