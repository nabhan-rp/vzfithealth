'use client';

import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, LogIn, PhoneCall, ShieldAlert } from 'lucide-react';
import type { VzAuthUser } from '@/lib/auth0Config';
import { OFFICIAL_HEALTH_HOTLINES } from '@/lib/seedData';
import type { DailyWellnessCheckin, Language } from '@/lib/types';

interface WellnessCheckinAndDirectoryProps {
  lang: Language;
  checkins: DailyWellnessCheckin[];
  authUser: VzAuthUser | null;
  onRequireAuth: () => void;
  onSaveCheckin: (entry: DailyWellnessCheckin) => void;
}

export function WellnessCheckinAndDirectory({
  lang,
  checkins,
  authUser,
  onRequireAuth,
  onSaveCheckin,
}: WellnessCheckinAndDirectoryProps) {
  const latest = checkins[0];
  const [sleepHours, setSleepHours] = useState(String(latest?.sleepHours ?? 7.5));
  const [waterGlasses, setWaterGlasses] = useState(String(latest?.waterGlasses ?? 8));
  const [restingHr, setRestingHr] = useState(String(latest?.restingHrBpm ?? 64));
  const [moodScore, setMoodScore] = useState<1 | 2 | 3 | 4 | 5>(latest?.moodScore ?? 4);
  const [stressLevel, setStressLevel] = useState<1 | 2 | 3 | 4 | 5>(latest?.stressLevel ?? 2);
  const [checklist, setChecklist] = useState(
    latest?.rehabChecklist ?? {
      mobilityStretch: true,
      medicationOrSupplements: true,
      screenFreeWindDown: false,
      sunlightWalk: true,
    }
  );
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      onRequireAuth();
      return;
    }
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
      note:
        note.trim() ||
        (lang === 'id' ? 'Check-in pemulihan harian tersimpan.' : 'Daily recovery check-in logged.'),
    });
    setNote('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Personal Daily Wellness & Recovery Check-in */}
      <section
        id="wellness-checkin-section"
        aria-labelledby="checkin-heading"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
      >
        <div className="pb-5 border-b border-slate-100 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Pemantauan Kebugaran & Pemulihan Pribadi · Tersimpan Lokal'
              : 'Personal Recovery & Daily Wellness Log · Stored Locally'}
          </p>
          <h2
            id="checkin-heading"
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'id' ? 'Check-in Harian Tidur, Hidrasi & Pemulihan' : 'Daily Sleep, Hydration & Recovery Check-in'}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-4">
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

            <div className="grid grid-cols-2 gap-3">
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
                  <option value={2}>2 — {lang === 'id' ? 'Kurang Fit' : 'Low'}</option>
                  <option value={1}>1 — {lang === 'id' ? 'Butuh Istirahat' : 'Struggling'}</option>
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

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {lang === 'id' ? 'Daftar Kebiasaan Pemulihan Hari Ini' : 'Today Recovery Habits'}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-300">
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
                  <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer">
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

            <div>
              <label
                htmlFor="wc-note"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Catatan Kondisi Tubuh' : 'Body & Recovery Note'}
              </label>
              <input
                id="wc-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Mis. Nyeri bahu jauh berkurang, tidur pulas'
                    : 'e.g. Shoulder soreness reduced, restful sleep'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {authUser ? (
                <button
                  type="submit"
                  className="px-4 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer"
                >
                  {lang === 'id' ? 'Simpan Check-in Harian' : 'Save Daily Check-in'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>
                    {lang === 'id'
                      ? 'Masuk (Auth0) untuk Simpan Check-in'
                      : 'Sign In (Auth0) to Save Check-in'}
                  </span>
                </button>
              )}
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Check className="w-4 h-4" />
                  {lang === 'id' ? 'Tersimpan' : 'Saved'}
                </span>
              )}
            </div>
          </form>

          {/* Check-in History */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Riwayat Check-in Terbaru' : 'Recent Check-in History'}
            </h3>
            {checkins.length === 0 ? (
              <div className="py-8 px-4 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-center space-y-1.5">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {lang === 'id'
                    ? 'Belum ada riwayat check-in harian.'
                    : 'No daily wellness check-ins yet.'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id'
                    ? 'Masuk dengan akun vz.gay untuk mulai merekam durasi tidur, hidrasi, nadi istirahat, dan kebiasaan pemulihan Anda.'
                    : 'Sign in with your vz.gay account to start logging sleep, hydration, resting heart rate, and recovery habits.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {checkins.slice(0, 5).map((entry) => {
                  const doneHabits = Object.values(entry.rehabChecklist).filter(Boolean).length;
                  return (
                    <div key={entry.id} className="py-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {entry.date}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {entry.sleepHours}j · {entry.waterGlasses} gelas · {entry.restingHrBpm} bpm ·{' '}
                          {doneHabits}/4 {lang === 'id' ? 'kebiasaan' : 'habits'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{entry.note}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Official Emergency & Health Hotline Directory */}
      <section
        id="directory-section"
        aria-labelledby="directory-heading"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
      >
        <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Kontak Resmi Kegawatdaruratan & Konseling Indonesia'
              : 'Verified Indonesian Emergency & Public Health Hotlines'}
          </p>
          <h2
            id="directory-heading"
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'id' ? 'Direktori Layanan Kesehatan Resmi' : 'Official Health Support Directory'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {OFFICIAL_HEALTH_HOTLINES.map((hotline) => (
            <div
              key={hotline.id}
              className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {lang === 'id' ? hotline.nameId : hotline.nameEn}
                  </h3>
                  <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-sky-700 dark:text-sky-400 tabular-nums shrink-0">
                    <PhoneCall className="w-3.5 h-3.5" />
                    {hotline.phone}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'id' ? hotline.descId : hotline.descEn}
                </p>
              </div>
              <a
                href={hotline.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-400"
              >
                <span>{hotline.url.replace(/^https?:\/\//, '')}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950/60 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <p>
            {lang === 'id'
              ? 'Penafian Medis: VZ Fit dan VZ Health menyediakan alat pemantauan kebugaran, agregasi berita kesehatan resmi, serta ruang dukungan komunitas sebaya. Platform ini tidak menggantikan diagnosis, terapi, atau penanganan kegawatdaruratan dari tenaga medis berlisensi.'
              : 'Medical Disclaimer: VZ Fit and VZ Health provide fitness tracking tools, official health news aggregation, and peer community support. They do not substitute for licensed clinical diagnosis, treatment, or emergency medical care.'}
          </p>
        </div>
      </section>
    </div>
  );
}
