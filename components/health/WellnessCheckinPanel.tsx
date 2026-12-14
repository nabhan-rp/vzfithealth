'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Check, RefreshCw } from 'lucide-react';
import type { VzAuthUser } from '@/lib/auth0Config';
import {
  DAILY_AFFIRMATIONS,
  EMOTION_TAG_CATALOG,
  getEmotionLabel,
  getStressTriggerLabel,
  STRESS_TRIGGER_CATALOG,
} from '@/lib/mentalHealth';
import type {
  DailyWellnessCheckin,
  EmotionTagId,
  Language,
  StressTriggerId,
} from '@/lib/types';

interface WellnessCheckinPanelProps {
  lang: Language;
  checkins: DailyWellnessCheckin[];
  authUser: VzAuthUser | null;
  migratedHealthCount?: number;
  onRequireAuth: () => void;
  onSaveCheckin: (entry: DailyWellnessCheckin) => void;
}

export function WellnessCheckinPanel({
  lang,
  checkins,
  authUser,
  migratedHealthCount = 0,
  onRequireAuth,
  onSaveCheckin,
}: WellnessCheckinPanelProps) {
  const latest = checkins[0];
  const [sleepHours, setSleepHours] = useState(String(latest?.sleepHours ?? 7.5));
  const [waterGlasses, setWaterGlasses] = useState(String(latest?.waterGlasses ?? 8));
  const [restingHr, setRestingHr] = useState(String(latest?.restingHrBpm ?? 64));
  const [moodScore, setMoodScore] = useState<1 | 2 | 3 | 4 | 5>(latest?.moodScore ?? 4);
  const [stressLevel, setStressLevel] = useState<1 | 2 | 3 | 4 | 5>(latest?.stressLevel ?? 2);
  const [selectedEmotions, setSelectedEmotions] = useState<EmotionTagId[]>(
    latest?.emotions ?? ['calm']
  );
  const [selectedTriggers, setSelectedTriggers] = useState<StressTriggerId[]>(
    latest?.stressTriggers ?? []
  );
  const [affirmationIdx, setAffirmationIdx] = useState(0);
  const [customAffirmation, setCustomAffirmation] = useState('');
  const [checklist, setChecklist] = useState(
    latest?.rehabChecklist ?? {
      mobilityStretch: true,
      medicationOrSupplements: true,
      screenFreeWindDown: false,
      sunlightWalk: true,
    }
  );
  const [mentalChecklist, setMentalChecklist] = useState(
    latest?.mentalCareChecklist ?? {
      breathingOrMeditation: false,
      socialConnection: true,
      digitalBoundary: false,
      adequateRest: true,
    }
  );
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const activePresetAffirmation = DAILY_AFFIRMATIONS[affirmationIdx % DAILY_AFFIRMATIONS.length];
  const effectiveAffirmation =
    customAffirmation.trim() ||
    (lang === 'id' ? activePresetAffirmation.textId : activePresetAffirmation.textEn);

  const toggleEmotion = (id: EmotionTagId) => {
    setSelectedEmotions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleTrigger = (id: StressTriggerId) => {
    setSelectedTriggers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const sleepNum = Math.max(0, Math.min(24, Number(sleepHours) || 7));
    const waterNum = Math.max(0, Math.min(30, Math.round(Number(waterGlasses) || 8)));
    const hrNum = Math.max(35, Math.min(180, Math.round(Number(restingHr) || 65)));

    onSaveCheckin({
      id: `wc-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      sleepHours: Math.round(sleepNum * 10) / 10,
      waterGlasses: waterNum,
      restingHrBpm: hrNum,
      moodScore,
      stressLevel,
      rehabChecklist: { ...checklist },
      emotions: [...selectedEmotions],
      stressTriggers: [...selectedTriggers],
      affirmation: effectiveAffirmation,
      mentalCareChecklist: { ...mentalChecklist },
      note:
        note.trim() ||
        (lang === 'id'
          ? 'Check-in fisik dan jurnal emosi harian tersimpan.'
          : 'Daily physical and emotional check-in logged.'),
    });
    setNote('');
    setCustomAffirmation('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3200);
  };

  return (
    <section
      id="wellness-checkin-section"
      aria-labelledby="checkin-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {authUser
              ? lang === 'id'
                ? `Jurnal Pribadi Terhubung ke Akun VZ · ${authUser.name}`
                : `Private Journal Linked to VZ Account · ${authUser.name}`
              : lang === 'id'
                ? 'Mode Tamu Aktif · Tersimpan lokal perangkat & otomatis tertaut saat login Akun VZ'
                : 'Guest Mode Active · Saved locally on device & auto-linked on VZ Account sign-in'}
          </p>
          <h2
            id="checkin-heading"
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'id'
              ? 'Check-in Harian Fisik, Jurnal Emosi & Afirmasi'
              : 'Daily Physical Check-in, Emotion Journal & Affirmations'}
          </h2>
          {authUser && migratedHealthCount > 0 && (
            <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {lang === 'id'
                ? `${migratedHealthCount} catatan kesehatan lokal sebelumnya otomatis tertaut ke profil Anda.`
                : `${migratedHealthCount} previous local guest wellness records automatically linked to your profile.`}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/mental"
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-sky-700 dark:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {lang === 'id' ? 'Buka Napas & PHQ-9' : 'Open Breathing & PHQ-9'}
          </Link>
          {!authUser && (
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              {lang === 'id' ? 'Masuk Akun VZ' : 'Sign In with VZ Account'}
            </button>
          )}
        </div>
      </div>

      {/* Daily Affirmation Strip */}
      <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
            {lang === 'id' ? 'Afirmasi Tenang Hari Ini' : 'Today Calming Affirmation'}
          </p>
          <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
            “{effectiveAffirmation}”
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCustomAffirmation('');
            setAffirmationIdx((prev) => (prev + 1) % DAILY_AFFIRMATIONS.length);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors self-start sm:self-center whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Ganti Afirmasi' : 'Next Affirmation'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-5">
          {/* Physical Vitals */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="wc-sleep"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Tidur (jam)' : 'Sleep (hrs)'}
              </label>
              <input
                id="wc-sleep"
                type="number"
                step="0.5"
                min={0}
                max={24}
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="wc-water"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Air (gelas)' : 'Water (cups)'}
              </label>
              <input
                id="wc-water"
                type="number"
                min={0}
                max={30}
                value={waterGlasses}
                onChange={(e) => setWaterGlasses(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="wc-hr"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Nadi Istirahat' : 'Resting HR'}
              </label>
              <input
                id="wc-hr"
                type="number"
                min={35}
                max={180}
                value={restingHr}
                onChange={(e) => setRestingHr(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Mood & Stress Scales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="wc-mood"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Skor Suasana Hati (1–5)' : 'Mood Score (1–5)'}
              </label>
              <select
                id="wc-mood"
                value={moodScore}
                onChange={(e) => setMoodScore(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value={5}>5 — {lang === 'id' ? 'Sangat Baik' : 'Great'}</option>
                <option value={4}>4 — {lang === 'id' ? 'Baik' : 'Good'}</option>
                <option value={3}>3 — {lang === 'id' ? 'Netral' : 'Neutral'}</option>
                <option value={2}>2 — {lang === 'id' ? 'Kurang Fit / Lelah' : 'Low / Tired'}</option>
                <option value={1}>1 — {lang === 'id' ? 'Berat / Butuh Jeda' : 'Struggling'}</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="wc-stress"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Tingkat Stres (1–5)' : 'Stress Level (1–5)'}
              </label>
              <select
                id="wc-stress"
                value={stressLevel}
                onChange={(e) => setStressLevel(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value={1}>1 — {lang === 'id' ? 'Sangat Tenang' : 'Very Calm'}</option>
                <option value={2}>2 — {lang === 'id' ? 'Ringan' : 'Low'}</option>
                <option value={3}>3 — {lang === 'id' ? 'Sedang' : 'Moderate'}</option>
                <option value={4}>4 — {lang === 'id' ? 'Tinggi' : 'High'}</option>
                <option value={5}>5 — {lang === 'id' ? 'Sangat Tinggi' : 'Overwhelmed'}</option>
              </select>
            </div>
          </div>

          {/* Emotion Selector */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {lang === 'id'
                ? 'Emosi yang Paling Terasa Hari Ini (pilih satu atau lebih)'
                : 'Emotions Present Today (select one or more)'}
            </legend>
            <div className="flex flex-wrap gap-2">
              {EMOTION_TAG_CATALOG.map((em) => {
                const active = selectedEmotions.includes(em.id);
                return (
                  <button
                    key={em.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleEmotion(em.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-sky-400'
                    }`}
                  >
                    {lang === 'id' ? em.labelId : em.labelEn}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Stress Triggers */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {lang === 'id' ? 'Pemicu Stres Utama (opsional)' : 'Key Stress Triggers (optional)'}
            </legend>
            <div className="flex flex-wrap gap-2">
              {STRESS_TRIGGER_CATALOG.map((tr) => {
                const active = selectedTriggers.includes(tr.id);
                return (
                  <button
                    key={tr.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTrigger(tr.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-amber-500'
                    }`}
                  >
                    {lang === 'id' ? tr.labelId : tr.labelEn}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Physical + Mental Self-Care Checklists */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {lang === 'id' ? 'Perawatan Fisik' : 'Physical Care'}
              </legend>
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {[
                  {
                    key: 'mobilityStretch' as const,
                    idLabel: 'Peregangan / Mobilitas 10 mnt',
                    enLabel: '10-min Mobility / Stretch',
                  },
                  {
                    key: 'medicationOrSupplements' as const,
                    idLabel: 'Obat / Vitamin Sesuai Jadwal',
                    enLabel: 'Meds / Supplements on Time',
                  },
                  {
                    key: 'screenFreeWindDown' as const,
                    idLabel: 'Tanpa Layar 1 Jam Sebelum Tidur',
                    enLabel: '1h Screen-Free Wind Down',
                  },
                  {
                    key: 'sunlightWalk' as const,
                    idLabel: 'Jalan Pagi & Sinar Matahari',
                    enLabel: 'Morning Sunlight Walk',
                  },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checklist[item.key]}
                      onChange={(e) =>
                        setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                    />
                    <span>{lang === 'id' ? item.idLabel : item.enLabel}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {lang === 'id' ? 'Perawatan Mental' : 'Mental Self-Care'}
              </legend>
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {[
                  {
                    key: 'breathingOrMeditation' as const,
                    idLabel: 'Latihan Napas / Jeda Hening',
                    enLabel: 'Paced Breathing / Quiet Pause',
                  },
                  {
                    key: 'socialConnection' as const,
                    idLabel: 'Berbincang dengan Orang Terdekat',
                    enLabel: 'Connected with Trusted People',
                  },
                  {
                    key: 'digitalBoundary' as const,
                    idLabel: 'Membatasi Berita / MedSos Berlebih',
                    enLabel: 'Set Digital / News Boundaries',
                  },
                  {
                    key: 'adequateRest' as const,
                    idLabel: 'Memberi Izin Diri untuk Istirahat',
                    enLabel: 'Allowed Time to Rest Without Guilt',
                  },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mentalChecklist[item.key]}
                      onChange={(e) =>
                        setMentalChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                    />
                    <span>{lang === 'id' ? item.idLabel : item.enLabel}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          {/* Custom Affirmation & Journal Reflection */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="wc-affirmation"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id'
                  ? 'Afirmasi Pribadi (opsional, ganti afirmasi di atas)'
                  : 'Custom Affirmation (optional, overrides preset above)'}
              </label>
              <input
                id="wc-affirmation"
                type="text"
                value={customAffirmation}
                onChange={(e) => setCustomAffirmation(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Tulis kalimat penguat diri versi Anda sendiri...'
                    : 'Write your own supportive reminder for today...'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="wc-note"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id'
                  ? 'Jurnal Refleksi Fisik & Emosi'
                  : 'Physical & Emotional Reflection Journal'}
              </label>
              <textarea
                id="wc-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Apa yang terasa ringan atau berat hari ini? Hal kecil apa yang membantu tubuh dan pikiran Anda lebih tenang?'
                    : 'What felt light or heavy today? What small step helped your body or mind feel steadier?'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {lang === 'id' ? 'Simpan Check-in & Jurnal' : 'Save Check-in & Journal'}
            </button>
            {savedNotice && (
              <span
                role="status"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
              >
                <Check className="w-4 h-4" />
                {lang === 'id' ? 'Tersimpan di perangkat Anda' : 'Saved on your device'}
              </span>
            )}
          </div>
        </form>

        {/* Check-in & Emotion Journal History */}
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Riwayat Check-in & Jurnal Terbaru' : 'Recent Check-in & Journal Entries'}
          </h3>
          {checkins.length === 0 ? (
            <div className="py-8 px-4 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {lang === 'id'
                  ? 'Belum ada catatan check-in harian.'
                  : 'No daily check-in entries yet.'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? 'Mulai catat tidur, hidrasi, emosi, dan pemicu stres Anda sekarang — bebas digunakan tanpa harus login terlebih dahulu.'
                  : 'Start logging sleep, hydration, emotions, and stress triggers right away — no sign-in required.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {checkins.slice(0, 8).map((entry) => {
                const donePhysical = Object.values(entry.rehabChecklist).filter(Boolean).length;
                const doneMental = entry.mentalCareChecklist
                  ? Object.values(entry.mentalCareChecklist).filter(Boolean).length
                  : 0;
                const emotionText = (entry.emotions ?? [])
                  .map((e) => getEmotionLabel(e, lang))
                  .join(' · ');
                const triggerText = (entry.stressTriggers ?? [])
                  .map((t) => getStressTriggerLabel(t, lang))
                  .join(' · ');

                return (
                  <article key={entry.id} className="py-4 first:pt-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {entry.date}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {entry.sleepHours}j · {entry.waterGlasses}{' '}
                        {lang === 'id' ? 'gelas' : 'cups'} · {entry.restingHrBpm} bpm
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-mono tabular-nums">
                        {lang === 'id' ? 'Mood' : 'Mood'} {entry.moodScore}/5 ·{' '}
                        {lang === 'id' ? 'Stres' : 'Stress'} {entry.stressLevel}/5 ·{' '}
                        {donePhysical + doneMental}/{entry.mentalCareChecklist ? 8 : 4}{' '}
                        {lang === 'id' ? 'kebiasaan' : 'habits'}
                      </span>
                    </p>
                    {emotionText && (
                      <p className="text-xs text-sky-700 dark:text-sky-400 font-medium">
                        {lang === 'id' ? 'Emosi: ' : 'Emotions: '}
                        {emotionText}
                      </p>
                    )}
                    {triggerText && (
                      <p className="text-xs text-amber-700 dark:text-amber-400">
                        {lang === 'id' ? 'Pemicu: ' : 'Triggers: '}
                        {triggerText}
                      </p>
                    )}
                    {entry.affirmation && (
                      <p className="text-xs italic text-slate-500 dark:text-slate-400">
                        “{entry.affirmation}”
                      </p>
                    )}
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {entry.note}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
