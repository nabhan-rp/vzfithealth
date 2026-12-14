import type { BmiCategoryCode, Language, RecoveryMood, RecoveryTopic, WorkoutCategory } from './types';

export function getBmiCategoryLabel(code: BmiCategoryCode, lang: Language): string {
  const map: Record<BmiCategoryCode, { id: string; en: string }> = {
    underweight: { id: 'Berat Kurang', en: 'Underweight' },
    normal: { id: 'Normal Ideal', en: 'Healthy Normal' },
    overweight: { id: 'Berat Berlebih', en: 'Overweight' },
    obese_1: { id: 'Obesitas I', en: 'Obese Class I' },
    obese_2: { id: 'Obesitas II', en: 'Obese Class II' },
  };
  return map[code][lang];
}

export function getWorkoutCategoryLabel(cat: WorkoutCategory, lang: Language): string {
  const map: Record<WorkoutCategory, { id: string; en: string }> = {
    running: { id: 'Lari', en: 'Running' },
    cycling: { id: 'Sepeda', en: 'Cycling' },
    strength: { id: 'Latihan Beban', en: 'Strength' },
    hiit: { id: 'HIIT / Interval', en: 'HIIT' },
    swimming: { id: 'Renang', en: 'Swimming' },
    yoga: { id: 'Yoga & Mobilitas', en: 'Yoga & Mobility' },
    walking: { id: 'Jalan Cepat', en: 'Brisk Walking' },
  };
  return map[cat][lang];
}

export function getRecoveryTopicLabel(topic: RecoveryTopic, lang: Language): string {
  const map: Record<RecoveryTopic, { id: string; en: string }> = {
    mental_curhat: { id: 'Ruang Curhat Mental', en: 'Mental Vent Space' },
    anxiety_burnout: { id: 'Kecemasan & Burnout', en: 'Anxiety & Burnout' },
    mental_wellness: { id: 'Kesehatan Mental', en: 'Mental Wellness' },
    injury_rehab: { id: 'Pemulihan Cedera', en: 'Injury Rehab' },
    post_illness: { id: 'Pasca-Sakit', en: 'Post-Illness' },
    healthy_habits: { id: 'Kebiasaan Sehat', en: 'Healthy Habits' },
    general_support: { id: 'Dukungan Umum', en: 'General Support' },
  };
  return map[topic][lang];
}

export function getRecoveryMoodLabel(mood: RecoveryMood, lang: Language): string {
  const map: Record<RecoveryMood, { id: string; en: string }> = {
    improving: { id: 'Membaik', en: 'Improving' },
    steady: { id: 'Stabil', en: 'Steady' },
    need_support: { id: 'Butuh Semangat', en: 'Needs Support' },
    milestone: { id: 'Pencapaian', en: 'Milestone' },
  };
  return map[mood][lang];
}

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Deterministic integer formatting across SSR (Node / Cloudflare Workers)
 * and every browser locale so hydration never mismatches between ',' and '.'.
 */
export function formatInteger(value: number, lang: Language): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value);
  const sep = lang === 'id' ? '.' : ',';
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/**
 * Deterministic timestamp formatting (WIB UTC+7 for Indonesian, UTC for English)
 * using explicit UTC calendar math so SSR and client hydration always produce
 * byte-identical text regardless of user timezone or clock skew.
 */
export function formatRelativeTime(iso: string, lang: Language): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso.slice(0, 10);

  const offsetMs = lang === 'id' ? 7 * 60 * 60 * 1000 : 0;
  const shifted = new Date(ts + offsetMs);
  const day = shifted.getUTCDate();
  const month = (lang === 'id' ? MONTHS_ID : MONTHS_EN)[shifted.getUTCMonth()];
  const year = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  const tz = lang === 'id' ? 'WIB' : 'UTC';

  return `${day} ${month} ${year} · ${hh}:${mm} ${tz}`;
}
