import type {
  EmotionTagId,
  Language,
  MentalScreeningInstrument,
  MentalSeverityBand,
  MindfulnessExerciseKind,
  StressTriggerId,
} from './types';

export interface ScreeningQuestion {
  index: number;
  textId: string;
  textEn: string;
  isSafetyItem?: boolean;
}

export interface ScreeningAnswerOption {
  score: 0 | 1 | 2 | 3;
  labelId: string;
  labelEn: string;
}

export interface ScreeningEvaluationResult {
  instrument: MentalScreeningInstrument;
  totalScore: number;
  maxScore: number;
  severity: MentalSeverityBand;
  labelId: string;
  labelEn: string;
  guidanceId: string;
  guidanceEn: string;
  crisisFlag: boolean;
}

export const SCREENING_ANSWER_OPTIONS: ScreeningAnswerOption[] = [
  { score: 0, labelId: 'Tidak pernah', labelEn: 'Not at all' },
  { score: 1, labelId: 'Beberapa hari', labelEn: 'Several days' },
  { score: 2, labelId: 'Lebih dari separuh waktu', labelEn: 'More than half the days' },
  { score: 3, labelId: 'Hampir setiap hari', labelEn: 'Nearly every day' },
];

export const PHQ9_QUESTIONS: ScreeningQuestion[] = [
  {
    index: 0,
    textId: 'Kurang berminat atau tidak menikmati hal-hal yang biasanya disukai.',
    textEn: 'Little interest or pleasure in doing things you normally enjoy.',
  },
  {
    index: 1,
    textId: 'Merasa murung, sedih, tertekan, atau putus asa.',
    textEn: 'Feeling down, depressed, or hopeless.',
  },
  {
    index: 2,
    textId: 'Sulit tidur, sering terbangun di malam hari, atau justru tidur berlebihan.',
    textEn: 'Trouble falling or staying asleep, or sleeping too much.',
  },
  {
    index: 3,
    textId: 'Merasa sangat lelah atau kehabisan energi sepanjang hari.',
    textEn: 'Feeling tired or having very little energy.',
  },
  {
    index: 4,
    textId: 'Nafsu makan berkurang drastis atau makan berlebihan.',
    textEn: 'Poor appetite or overeating.',
  },
  {
    index: 5,
    textId: 'Merasa buruk tentang diri sendiri, gagal, atau mengecewakan orang terdekat.',
    textEn: 'Feeling bad about yourself — or that you have let yourself or family down.',
  },
  {
    index: 6,
    textId: 'Sulit berkonsentrasi saat membaca, belajar, bekerja, atau menonton.',
    textEn: 'Trouble concentrating on reading, studying, working, or watching.',
  },
  {
    index: 7,
    textId: 'Bergerak atau berbicara jauh lebih lambat, atau justru gelisah tidak bisa diam.',
    textEn: 'Moving or speaking noticeably slower, or feeling restless and unable to stay still.',
  },
  {
    index: 8,
    textId: 'Muncul pikiran bahwa lebih baik tidak ada lagi atau keinginan menyakiti diri sendiri.',
    textEn: 'Thoughts that you would be better off gone or of hurting yourself in some way.',
    isSafetyItem: true,
  },
];

export const GAD7_QUESTIONS: ScreeningQuestion[] = [
  {
    index: 0,
    textId: 'Merasa gugup, cemas, atau sangat tegang.',
    textEn: 'Feeling nervous, anxious, or on edge.',
  },
  {
    index: 1,
    textId: 'Tidak mampu menghentikan atau mengendalikan rasa khawatir.',
    textEn: 'Not being able to stop or control worrying.',
  },
  {
    index: 2,
    textId: 'Terlalu mengkhawatirkan berbagai hal yang berbeda.',
    textEn: 'Worrying too much about different things.',
  },
  {
    index: 3,
    textId: 'Sulit untuk merasa rileks atau menenangkan pikiran.',
    textEn: 'Trouble relaxing or calming your mind.',
  },
  {
    index: 4,
    textId: 'Merasa sangat gelisah hingga sulit duduk diam.',
    textEn: 'Being so restless that it is hard to sit still.',
  },
  {
    index: 5,
    textId: 'Mudah tersinggung, kesal, atau cepat marah.',
    textEn: 'Becoming easily annoyed or irritable.',
  },
  {
    index: 6,
    textId: 'Merasa takut seolah sesuatu yang buruk akan terjadi.',
    textEn: 'Feeling afraid as if something awful might happen.',
  },
];

function clampAnswerScore(raw: number): 0 | 1 | 2 | 3 {
  if (!Number.isFinite(raw)) return 0;
  const rounded = Math.round(raw);
  if (rounded <= 0) return 0;
  if (rounded >= 3) return 3;
  return rounded as 1 | 2;
}

export function evaluatePhq9(answers: number[]): ScreeningEvaluationResult {
  const normalized = PHQ9_QUESTIONS.map((_, idx) => clampAnswerScore(answers[idx] ?? 0));
  const totalScore = normalized.reduce<number>((sum, val) => sum + val, 0);
  const safetyItemScore = normalized[8] ?? 0;

  let severity: MentalSeverityBand = 'minimal';
  let labelId = 'Gejala Minimal';
  let labelEn = 'Minimal Symptoms';
  let guidanceId =
    'Kondisi suasana hati terpantau stabil. Pertahankan pola tidur teratur, aktivitas fisik ringan, dan jeda istirahat yang cukup.';
  let guidanceEn =
    'Your mood indicators appear steady. Keep up regular sleep hygiene, gentle movement, and restorative breaks.';

  if (totalScore >= 20) {
    severity = 'severe';
    labelId = 'Indikasi Berat';
    labelEn = 'Severe Range';
    guidanceId =
      'Beban emosional yang Anda rasakan cukup berat. Sangat disarankan untuk segera berbincang dengan psikolog klinis, psikiater, atau layanan konseling resmi seperti healing119.id (119 ext. 8).';
    guidanceEn =
      'You are carrying a heavy emotional load. Speaking promptly with a licensed psychologist, psychiatrist, or official counseling service such as healing119.id (119 ext. 8) is strongly recommended.';
  } else if (totalScore >= 15) {
    severity = 'moderately_severe';
    labelId = 'Indikasi Sedang–Berat';
    labelEn = 'Moderately Severe Range';
    guidanceId =
      'Gejala sudah cukup memengaruhi keseharian. Pertimbangkan menjadwalkan konsultasi profesional di Puskesmas/Poli Jiwa atau layanan konseling terpercaya, sambil tetap menjaga dukungan orang terdekat.';
    guidanceEn =
      'Symptoms may be noticeably affecting daily life. Consider scheduling a consultation with a mental health professional while staying connected with trusted support.';
  } else if (totalScore >= 10) {
    severity = 'moderate';
    labelId = 'Indikasi Sedang';
    labelEn = 'Moderate Range';
    guidanceId =
      'Ada tekanan emosional yang patut diperhatikan. Coba kurangi beban berlebih, rutinkan latihan pernapasan dan jurnal emosi, serta pertimbangkan berkonsultasi dengan konselor jika keluhan bertahan lebih dari 2 minggu.';
    guidanceEn =
      'Notable emotional strain is present. Ease non-essential loads, practice daily breathing and mood journaling, and consider speaking with a counselor if this persists beyond two weeks.';
  } else if (totalScore >= 5) {
    severity = 'mild';
    labelId = 'Indikasi Ringan';
    labelEn = 'Mild Range';
    guidanceId =
      'Terdapat tanda kelelahan suasana hati ringan. Beri ruang untuk istirahat berkualitas, kurangi paparan layar sebelum tidur, dan pantau kembali lewat check-in harian.';
    guidanceEn =
      'Mild mood fatigue is present. Prioritize restorative rest, reduce late-night screen exposure, and track changes through daily check-ins.';
  }

  return {
    instrument: 'phq9',
    totalScore,
    maxScore: 27,
    severity,
    labelId,
    labelEn,
    guidanceId,
    guidanceEn,
    crisisFlag: safetyItemScore > 0 || totalScore >= 15,
  };
}

export function evaluateGad7(answers: number[]): ScreeningEvaluationResult {
  const normalized = GAD7_QUESTIONS.map((_, idx) => clampAnswerScore(answers[idx] ?? 0));
  const totalScore = normalized.reduce<number>((sum, val) => sum + val, 0);

  let severity: MentalSeverityBand = 'minimal';
  let labelId = 'Kecemasan Minimal';
  let labelEn = 'Minimal Anxiety';
  let guidanceId =
    'Tingkat kecemasan berada pada rentang rendah. Teruskan rutinitas sehat dan latihan napas ringan untuk menjaga ketenangan.';
  let guidanceEn =
    'Anxiety indicators are in the minimal range. Maintain healthy routines and light breathing breaks to stay grounded.';

  if (totalScore >= 15) {
    severity = 'severe';
    labelId = 'Kecemasan Tinggi';
    labelEn = 'Severe Range';
    guidanceId =
      'Kecemasan terasa intens dan menguras energi. Gunakan latihan Grounding 5-4-3-2-1 saat pikiran berpacu, dan pertimbangkan dukungan profesional melalui psikolog atau layanan konseling resmi (119 ext. 8).';
    guidanceEn =
      'Anxiety feels intense and draining. Try 5-4-3-2-1 Grounding when thoughts race, and consider reaching out to a licensed professional or official counseling hotline (119 ext. 8).';
  } else if (totalScore >= 10) {
    severity = 'moderate';
    labelId = 'Kecemasan Sedang';
    labelEn = 'Moderate Range';
    guidanceId =
      'Rasa khawatir cukup sering muncul. Luangkan 5 menit untuk Box Breathing (4-4-4-4), catat pemicu stres utama di Check-in, dan pertimbangkan sesi konseling jika mulai mengganggu tidur atau pekerjaan.';
    guidanceEn =
      'Worry is showing up frequently. Spend 5 minutes with Box Breathing (4-4-4-4), log key stress triggers in Check-in, and consider counseling if sleep or focus is disrupted.';
  } else if (totalScore >= 5) {
    severity = 'mild';
    labelId = 'Kecemasan Ringan';
    labelEn = 'Mild Range';
    guidanceId =
      'Ada ketegangan ringan yang umum muncul saat aktivitas padat. Atur jeda tanpa notifikasi, batasi kafein sore, dan coba latihan pernapasan 4-6.';
    guidanceEn =
      'Mild tension is common during busy stretches. Schedule notification-free breaks, limit late caffeine, and try 4-6 resonance breathing.';
  }

  return {
    instrument: 'gad7',
    totalScore,
    maxScore: 21,
    severity,
    labelId,
    labelEn,
    guidanceId,
    guidanceEn,
    crisisFlag: totalScore >= 15,
  };
}

export function getSeverityLabel(severity: MentalSeverityBand, lang: Language): string {
  const map: Record<MentalSeverityBand, { id: string; en: string }> = {
    minimal: { id: 'Minimal', en: 'Minimal' },
    mild: { id: 'Ringan', en: 'Mild' },
    moderate: { id: 'Sedang', en: 'Moderate' },
    moderately_severe: { id: 'Sedang–Berat', en: 'Moderately Severe' },
    severe: { id: 'Berat / Tinggi', en: 'Severe' },
  };
  return map[severity][lang];
}

export interface BreathingPhaseSpec {
  phase: 'inhale' | 'hold' | 'exhale' | 'rest';
  labelId: string;
  labelEn: string;
  durationSec: number;
  targetScale: number;
}

export interface BreathingProtocolSpec {
  id: Exclude<MindfulnessExerciseKind, 'grounding_54321'>;
  nameId: string;
  nameEn: string;
  ratioLabel: string;
  descId: string;
  descEn: string;
  recommendedCycles: number;
  phases: BreathingPhaseSpec[];
}

export const BREATHING_PROTOCOLS: BreathingProtocolSpec[] = [
  {
    id: 'box_4444',
    nameId: 'Box Breathing',
    nameEn: 'Box Breathing',
    ratioLabel: '4-4-4-4',
    descId: 'Menurunkan ketegangan mendadak dan mengembalikan fokus dalam hitungan menit.',
    descEn: 'Calms acute tension and steadies focus within minutes.',
    recommendedCycles: 4,
    phases: [
      { phase: 'inhale', labelId: 'Tarik Napas Perlahan', labelEn: 'Inhale Slowly', durationSec: 4, targetScale: 1.24 },
      { phase: 'hold', labelId: 'Tahan dengan Rileks', labelEn: 'Hold Gently', durationSec: 4, targetScale: 1.24 },
      { phase: 'exhale', labelId: 'Hembuskan Teratur', labelEn: 'Exhale Steadily', durationSec: 4, targetScale: 0.88 },
      { phase: 'rest', labelId: 'Jeda Tenang', labelEn: 'Rest Quietly', durationSec: 4, targetScale: 0.88 },
    ],
  },
  {
    id: 'relax_478',
    nameId: 'Relaksasi 4-7-8',
    nameEn: '4-7-8 Relaxation',
    ratioLabel: '4-7-8',
    descId: 'Mengaktifkan respons parasimpatik untuk meredakan cemas dan membantu tidur lebih pulas.',
    descEn: 'Activates parasympathetic calm to ease anxiety and support deeper sleep.',
    recommendedCycles: 4,
    phases: [
      { phase: 'inhale', labelId: 'Tarik Napas lewat Hidung', labelEn: 'Inhale Through Nose', durationSec: 4, targetScale: 1.26 },
      { phase: 'hold', labelId: 'Tahan Napas', labelEn: 'Hold Breath', durationSec: 7, targetScale: 1.26 },
      { phase: 'exhale', labelId: 'Hembuskan Panjang', labelEn: 'Long Slow Exhale', durationSec: 8, targetScale: 0.86 },
    ],
  },
  {
    id: 'resonance_46',
    nameId: 'Resonance Calm',
    nameEn: 'Resonance Calm',
    ratioLabel: '4-6',
    descId: 'Ritme napas lembut tanpa tahanan, nyaman untuk pemula dan stabilisasi detak jantung.',
    descEn: 'Gentle breath cadence with no holds, beginner-friendly for steady heart rhythm.',
    recommendedCycles: 6,
    phases: [
      { phase: 'inhale', labelId: 'Tarik Napas Lembut', labelEn: 'Gentle Inhale', durationSec: 4, targetScale: 1.22 },
      { phase: 'exhale', labelId: 'Hembuskan Lebih Panjang', labelEn: 'Longer Soft Exhale', durationSec: 6, targetScale: 0.88 },
    ],
  },
];

export interface BreathingSnapshot {
  cycleIndex: number;
  completedCycles: number;
  phaseIndex: number;
  phase: BreathingPhaseSpec;
  phaseRemainingSec: number;
  phaseProgress: number;
}

export function computeBreathingPhaseAtElapsed(
  protocol: BreathingProtocolSpec,
  elapsedMs: number
): BreathingSnapshot {
  const safeMs = Math.max(0, elapsedMs);
  const cycleDurationSec = protocol.phases.reduce((sum, p) => sum + p.durationSec, 0);
  const cycleDurationMs = Math.max(1000, cycleDurationSec * 1000);

  const completedCycles = Math.floor(safeMs / cycleDurationMs);
  let offsetMs = safeMs % cycleDurationMs;

  for (let i = 0; i < protocol.phases.length; i++) {
    const p = protocol.phases[i];
    const phaseMs = p.durationSec * 1000;
    if (offsetMs < phaseMs || i === protocol.phases.length - 1) {
      const remainingMs = Math.max(0, phaseMs - offsetMs);
      return {
        cycleIndex: completedCycles + 1,
        completedCycles,
        phaseIndex: i,
        phase: p,
        phaseRemainingSec: Math.ceil(remainingMs / 1000),
        phaseProgress: Math.min(1, Math.max(0, offsetMs / phaseMs)),
      };
    }
    offsetMs -= phaseMs;
  }

  const first = protocol.phases[0];
  return {
    cycleIndex: 1,
    completedCycles: 0,
    phaseIndex: 0,
    phase: first,
    phaseRemainingSec: first.durationSec,
    phaseProgress: 0,
  };
}

export interface GroundingStepSpec {
  count: 5 | 4 | 3 | 2 | 1;
  senseId: string;
  senseEn: string;
  promptId: string;
  promptEn: string;
  placeholderId: string;
  placeholderEn: string;
}

export const GROUNDING_54321_STEPS: GroundingStepSpec[] = [
  {
    count: 5,
    senseId: 'Hal yang Anda Lihat',
    senseEn: 'Things You Can See',
    promptId: 'Amati sekeliling dengan tenang dan sebutkan 5 benda, warna, atau cahaya yang terlihat.',
    promptEn: 'Look around calmly and notice 5 objects, colors, or light details nearby.',
    placeholderId: 'Contoh: meja kayu, cahaya jendela, gelas air, tanaman, buku...',
    placeholderEn: 'e.g. wooden desk, window light, water glass, plant, notebook...',
  },
  {
    count: 4,
    senseId: 'Hal yang Anda Sentuh',
    senseEn: 'Things You Can Touch',
    promptId: 'Rasakan 4 tekstur fisik yang bersentuhan dengan tubuh Anda saat ini.',
    promptEn: 'Notice 4 physical textures touching your body right now.',
    placeholderId: 'Contoh: permukaan kursi, kain baju, lantai di telapak kaki, udara sejuk...',
    placeholderEn: 'e.g. chair backrest, shirt fabric, floor under feet, cool air...',
  },
  {
    count: 3,
    senseId: 'Suara yang Anda Dengar',
    senseEn: 'Sounds You Can Hear',
    promptId: 'Dengarkan 3 suara lembut di sekitar, baik yang dekat maupun dari kejauhan.',
    promptEn: 'Listen for 3 distinct sounds around you, near or distant.',
    placeholderId: 'Contoh: embusan kipas, suara burung, langkah di luar ruangan...',
    placeholderEn: 'e.g. gentle fan hum, distant birds, footsteps outside...',
  },
  {
    count: 2,
    senseId: 'Aroma yang Anda Cium',
    senseEn: 'Scents You Can Smell',
    promptId: 'Tarik napas pelan dan kenali 2 aroma di sekitar (atau ingat 2 aroma yang menenangkan).',
    promptEn: 'Breathe softly and notice 2 scents nearby (or recall 2 comforting aromas).',
    placeholderId: 'Contoh: aroma teh hangat, sabun bersih, udara habis hujan...',
    placeholderEn: 'e.g. warm tea, clean soap, fresh rain air...',
  },
  {
    count: 1,
    senseId: 'Hal yang Dirasakan / Disyukuri',
    senseEn: 'Thing You Taste or Appreciate',
    promptId: 'Kenali 1 rasa di lidah atau tuliskan 1 hal kecil yang Anda syukuri detik ini.',
    promptEn: 'Notice 1 taste right now or name 1 small thing you appreciate today.',
    placeholderId: 'Contoh: segelas air putih, atau fakta bahwa saya masih terus bertahan...',
    placeholderEn: 'e.g. a sip of cool water, or simply taking a moment to pause...',
  },
];

export const EMOTION_TAG_CATALOG: Array<{
  id: EmotionTagId;
  labelId: string;
  labelEn: string;
  tone: 'positive' | 'neutral' | 'challenging';
}> = [
  { id: 'calm', labelId: 'Tenang', labelEn: 'Calm', tone: 'positive' },
  { id: 'grateful', labelId: 'Bersyukur', labelEn: 'Grateful', tone: 'positive' },
  { id: 'focused', labelId: 'Fokus', labelEn: 'Focused', tone: 'positive' },
  { id: 'hopeful', labelId: 'Berharap', labelEn: 'Hopeful', tone: 'positive' },
  { id: 'tired', labelId: 'Lelah', labelEn: 'Tired', tone: 'neutral' },
  { id: 'anxious', labelId: 'Cemas', labelEn: 'Anxious', tone: 'challenging' },
  { id: 'stressed', labelId: 'Tertekan', labelEn: 'Stressed', tone: 'challenging' },
  { id: 'overwhelmed', labelId: 'Kewalahan', labelEn: 'Overwhelmed', tone: 'challenging' },
];

export const STRESS_TRIGGER_CATALOG: Array<{
  id: StressTriggerId;
  labelId: string;
  labelEn: string;
}> = [
  { id: 'work_study', labelId: 'Kerja / Studi', labelEn: 'Work / Study' },
  { id: 'finances', labelId: 'Keuangan', labelEn: 'Finances' },
  { id: 'relationships', labelId: 'Relasi & Keluarga', labelEn: 'Relationships' },
  { id: 'poor_sleep', labelId: 'Kurang Tidur', labelEn: 'Poor Sleep' },
  { id: 'social_media', labelId: 'Berita / MedSos', labelEn: 'News / Social Media' },
  { id: 'physical_health', labelId: 'Kondisi Fisik', labelEn: 'Physical Health' },
  { id: 'other', labelId: 'Lainnya', labelEn: 'Other' },
];

export const DAILY_AFFIRMATIONS: Array<{ id: string; textId: string; textEn: string }> = [
  {
    id: 'aff-1',
    textId: 'Saya tidak harus menyelesaikan semuanya hari ini; satu langkah kecil yang tenang sudah cukup.',
    textEn: 'I do not have to solve everything today; one calm small step is enough.',
  },
  {
    id: 'aff-2',
    textId: 'Beristirahat bukan tanda kelemahan, melainkan cara tubuh dan pikiran memulihkan diri.',
    textEn: 'Resting is not a weakness; it is how my body and mind rebuild strength.',
  },
  {
    id: 'aff-3',
    textId: 'Perasaan yang berat saat ini bersifat sementara, dan saya berhak meminta bantuan kapan pun dibutuhkan.',
    textEn: 'Heavy feelings are temporary, and I deserve support whenever I need it.',
  },
  {
    id: 'aff-4',
    textId: 'Saya dapat mengatur napas, menenangkan pikiran, dan menghadapi hal yang berada dalam kendali saya.',
    textEn: 'I can steady my breath, ground my thoughts, and focus on what is within my control.',
  },
  {
    id: 'aff-5',
    textId: 'Progres pemulihan tidak selalu lurus; hari yang lambat tetap bagian dari perjalanan sehat saya.',
    textEn: 'Recovery is rarely linear; slower days are still a valid part of my healing.',
  },
  {
    id: 'aff-6',
    textId: 'Saya layak diperlakukan dengan lembut — termasuk oleh pikiran saya sendiri.',
    textEn: 'I deserve kindness and patience — especially from my own thoughts.',
  },
];

export function getEmotionLabel(id: EmotionTagId, lang: Language): string {
  const item = EMOTION_TAG_CATALOG.find((e) => e.id === id);
  return item ? (lang === 'id' ? item.labelId : item.labelEn) : id;
}

export function getStressTriggerLabel(id: StressTriggerId, lang: Language): string {
  const item = STRESS_TRIGGER_CATALOG.find((t) => t.id === id);
  return item ? (lang === 'id' ? item.labelId : item.labelEn) : id;
}

export function getExerciseLabel(kind: MindfulnessExerciseKind, lang: Language): string {
  if (kind === 'grounding_54321') {
    return lang === 'id' ? 'Grounding 5-4-3-2-1' : '5-4-3-2-1 Grounding';
  }
  const found = BREATHING_PROTOCOLS.find((p) => p.id === kind);
  if (!found) return kind;
  return `${lang === 'id' ? found.nameId : found.nameEn} (${found.ratioLabel})`;
}

/**
 * Pure deduplicating merge helper used when automatically linking local guest
 * records (screenings, mindfulness sessions, check-ins) to an Akun VZ profile.
 */
export function mergeUniqueRecordsById<T extends { id: string }>(
  primary: T[],
  incoming: T[],
  maxItems = 120
): { merged: T[]; addedCount: number } {
  const seen = new Set(primary.map((item) => item.id));
  const newOnes: T[] = [];
  for (const item of incoming) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    newOnes.push(item);
  }
  return {
    merged: [...newOnes, ...primary].slice(0, maxItems),
    addedCount: newOnes.length,
  };
}
