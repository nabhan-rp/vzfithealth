'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Pause, Play, Plus, RotateCcw, Search, Trash2, CheckCircle2 } from 'lucide-react';
import {
  calculatePaceMetrics,
  calculateWorkoutCalories,
  formatStopwatchMs,
} from '@/lib/fitnessEngine';
import { formatInteger, getWorkoutCategoryLabel } from '@/lib/i18n';
import type {
  Language,
  WorkoutCategory,
  WorkoutEntry,
  WorkoutIntensity,
} from '@/lib/types';

interface WorkoutHubPanelProps {
  lang: Language;
  workouts: WorkoutEntry[];
  userWeightKg: number;
  weeklyMinuteGoal: number;
  onAddWorkout: (entry: WorkoutEntry) => void;
  onDeleteWorkout: (id: string) => void;
}

const CATEGORIES: WorkoutCategory[] = [
  'running',
  'cycling',
  'strength',
  'hiit',
  'swimming',
  'yoga',
  'walking',
];

export function WorkoutHubPanel({
  lang,
  workouts,
  userWeightKg,
  weeklyMinuteGoal,
  onAddWorkout,
  onDeleteWorkout,
}: WorkoutHubPanelProps) {
  // Workout Logger State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('running');
  const [intensity, setIntensity] = useState<WorkoutIntensity>('moderate');
  const [durationMin, setDurationMin] = useState('30');
  const [distanceKm, setDistanceKm] = useState('5.0');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Filter & Search State
  const [filterCat, setFilterCat] = useState<'all' | WorkoutCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Live Stopwatch Timer State (drift-free millisecond precision)
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const accumulatedMsRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    startedAtRef.current = performance.now();
    const id = window.setInterval(() => {
      if (startedAtRef.current === null) return;
      setElapsedMs(accumulatedMsRef.current + (performance.now() - startedAtRef.current));
    }, 31);
    return () => {
      window.clearInterval(id);
      if (startedAtRef.current !== null) {
        accumulatedMsRef.current += performance.now() - startedAtRef.current;
        startedAtRef.current = null;
      }
    };
  }, [timerRunning]);

  const getCurrentElapsedMs = () =>
    timerRunning && startedAtRef.current !== null
      ? accumulatedMsRef.current + (performance.now() - startedAtRef.current)
      : elapsedMs;

  const formattedTimer = formatStopwatchMs(elapsedMs);

  const durationNum = Number(durationMin);
  const distanceNum = distanceKm.trim() === '' ? undefined : Number(distanceKm);
  const previewCalories = calculateWorkoutCalories(
    category,
    intensity,
    Number.isFinite(durationNum) && durationNum > 0 ? durationNum : 30,
    userWeightKg
  );
  const previewPace = calculatePaceMetrics(
    Number.isFinite(durationNum) && durationNum > 0 ? durationNum : 0,
    distanceNum && Number.isFinite(distanceNum) ? distanceNum : undefined
  );

  const handleLogWorkout = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError(
        lang === 'id'
          ? 'Masukkan nama sesi latihan (minimal 2 karakter).'
          : 'Enter a workout session title (at least 2 characters).'
      );
      return;
    }
    if (!Number.isFinite(durationNum) || durationNum < 1 || durationNum > 720) {
      setError(
        lang === 'id'
          ? 'Durasi latihan harus antara 1–720 menit.'
          : 'Duration must be between 1 and 720 minutes.'
      );
      return;
    }
    if (distanceNum !== undefined && (!Number.isFinite(distanceNum) || distanceNum < 0 || distanceNum > 300)) {
      setError(
        lang === 'id'
          ? 'Jarak tempuh tidak valid (0–300 km).'
          : 'Distance must be between 0 and 300 km.'
      );
      return;
    }
    setError(null);

    const caloriesKcal = calculateWorkoutCalories(category, intensity, durationNum, userWeightKg);
    onAddWorkout({
      id: `wo-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      title: trimmedTitle,
      category,
      durationMin: Math.round(durationNum),
      distanceKm: distanceNum && distanceNum > 0 ? Math.round(distanceNum * 100) / 100 : undefined,
      intensity,
      caloriesKcal,
      source: 'manual',
      notes: notes.trim() || undefined,
    });
    setTitle('');
    setNotes('');
  };

  const handleSaveTimerSession = () => {
    const finalMs = getCurrentElapsedMs();
    const finalFormatted = formatStopwatchMs(finalMs).full;
    const mins = Math.max(1, Math.round(finalMs / 60_000));
    const caloriesKcal = calculateWorkoutCalories(category, intensity, mins, userWeightKg);
    onAddWorkout({
      id: `wo-timer-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      title:
        lang === 'id'
          ? `Sesi Timer · ${getWorkoutCategoryLabel(category, 'id')}`
          : `Timed Session · ${getWorkoutCategoryLabel(category, 'en')}`,
      category,
      durationMin: mins,
      intensity,
      caloriesKcal,
      source: 'timer',
      notes:
        laps.length > 0
          ? `${laps.length} lap (${finalFormatted})`
          : `Durasi timer ${finalFormatted}`,
    });
    setTimerRunning(false);
    accumulatedMsRef.current = 0;
    startedAtRef.current = null;
    setElapsedMs(0);
    setLaps([]);
  };

  const totalWeeklyMinutes = workouts.reduce((sum, w) => sum + w.durationMin, 0);
  const totalWeeklyCalories = workouts.reduce((sum, w) => sum + w.caloriesKcal, 0);
  const totalWeeklyKm =
    Math.round(workouts.reduce((sum, w) => sum + (w.distanceKm ?? 0), 0) * 10) / 10;
  const goalPct = Math.min(100, Math.round((totalWeeklyMinutes / Math.max(1, weeklyMinuteGoal)) * 100));

  const filteredWorkouts = workouts.filter((w) => {
    const matchCat = filterCat === 'all' || w.category === filterCat;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      w.title.toLowerCase().includes(q) ||
      (w.notes ?? '').toLowerCase().includes(q) ||
      getWorkoutCategoryLabel(w.category, lang).toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <section
      id="workouts-section"
      aria-labelledby="workouts-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Kalkulator Kalori MET, Pace Lari & Timer Interval'
              : 'MET Calorie Engine, Running Pace & Live Timer'}
          </p>
          <h2
            id="workouts-heading"
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'id' ? 'Jadwal & Log Workout Harian' : 'Daily Workout Planner & Log'}
          </h2>
        </div>

        {/* Weekly WHO/Kemenkes 150-min Progress */}
        <div className="sm:text-right min-w-[220px]">
          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span>{lang === 'id' ? 'Target Mingguan (WHO)' : 'Weekly Goal (WHO)'}</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
              {totalWeeklyMinutes} / {weeklyMinuteGoal} mnt ({goalPct}%)
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${goalPct}%` }}
              className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Quick Workout Form + Live Stopwatch */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleLogWorkout} className="space-y-3.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Catat Sesi Latihan Baru' : 'Log New Workout Session'}
            </h3>

            <div>
              <label
                htmlFor="wo-title"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Nama Latihan' : 'Session Title'}
              </label>
              <input
                id="wo-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  lang === 'id' ? 'Mis. Lari Tempo 5K Sore' : 'e.g. Evening 5K Tempo Run'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="wo-category"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {lang === 'id' ? 'Cabang Olahraga' : 'Activity Type'}
                </label>
                <select
                  id="wo-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WorkoutCategory)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {getWorkoutCategoryLabel(c, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="wo-intensity"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {lang === 'id' ? 'Intensitas' : 'Intensity'}
                </label>
                <select
                  id="wo-intensity"
                  value={intensity}
                  onChange={(e) => setIntensity(e.target.value as WorkoutIntensity)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  <option value="light">{lang === 'id' ? 'Ringan' : 'Light'}</option>
                  <option value="moderate">{lang === 'id' ? 'Sedang' : 'Moderate'}</option>
                  <option value="vigorous">{lang === 'id' ? 'Tinggi / Vigorous' : 'Vigorous'}</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="wo-duration"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {lang === 'id' ? 'Durasi (menit)' : 'Duration (min)'}
                </label>
                <input
                  id="wo-duration"
                  type="number"
                  min={1}
                  max={720}
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="wo-distance"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  {lang === 'id' ? 'Jarak (km, opsional)' : 'Distance (km, optional)'}
                </label>
                <input
                  id="wo-distance"
                  type="number"
                  step="0.1"
                  min={0}
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="wo-notes"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Catatan (opsional)' : 'Notes (optional)'}
              </label>
              <input
                id="wo-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  lang === 'id' ? 'Mis. Heart rate rata-rata 148 bpm' : 'e.g. Avg HR 148 bpm'
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 rounded-lg font-mono tabular-nums">
              <span>
                {lang === 'id' ? 'Estimasi Kalori:' : 'Est. Burn:'}{' '}
                <strong className="text-slate-900 dark:text-white">{previewCalories} kcal</strong>
              </span>
              {previewPace.paceMinPerKm && (
                <span>
                  Pace: <strong className="text-slate-900 dark:text-white">{previewPace.paceMinPerKm}</strong>
                </span>
              )}
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'id' ? 'Simpan Latihan' : 'Save Workout'}</span>
            </button>
          </form>

          {/* Live Stopwatch Divider Section */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Stopwatch Sesi Langsung' : 'Live Session Stopwatch'}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {getWorkoutCategoryLabel(category, lang)}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/70 px-4 py-3 rounded-lg">
              <span
                data-testid="live-stopwatch-value"
                className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight whitespace-nowrap"
              >
                {formattedTimer.main}
                <span className="text-base font-semibold text-emerald-600 dark:text-emerald-400">
                  .{formattedTimer.ms}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>
                    {timerRunning
                      ? lang === 'id'
                        ? 'Jeda'
                        : 'Pause'
                      : lang === 'id'
                        ? 'Mulai'
                        : 'Start'}
                  </span>
                </button>
                {elapsedMs > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setLaps((prev) => [...prev, getCurrentElapsedMs()])}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Lap
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveTimerSession}
                      aria-label={lang === 'id' ? 'Selesaikan dan simpan timer' : 'Complete and save timer'}
                      className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        accumulatedMsRef.current = 0;
                        startedAtRef.current = null;
                        setElapsedMs(0);
                        setLaps([]);
                      }}
                      aria-label="Reset timer"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
            {laps.length > 0 && (
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                Laps: {laps.map((l, idx) => `#${idx + 1} ${formatStopwatchMs(l).full}`).join(' · ')}
              </p>
            )}
          </div>
        </div>

        {/* Right: Weekly Summary + Searchable Filterable Log */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-3 gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Total Durasi' : 'Total Minutes'}
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totalWeeklyMinutes} <span className="text-xs font-normal text-slate-500">mnt</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Total Kalori' : 'Calories Burned'}
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {formatInteger(totalWeeklyCalories, lang)}{' '}
                <span className="text-xs font-normal text-slate-500">kcal</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Jarak Tempuh' : 'Total Distance'}
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totalWeeklyKm} <span className="text-xs font-normal text-slate-500">km</span>
              </p>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="wo-search" className="sr-only">
                {lang === 'id' ? 'Cari riwayat latihan' : 'Search workouts'}
              </label>
              <input
                id="wo-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'id' ? 'Cari latihan atau catatan...' : 'Search workouts or notes...'}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-x-auto">
              {(['all', 'running', 'cycling', 'strength', 'yoga'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCat(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    filterCat === cat
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat === 'all'
                    ? lang === 'id'
                      ? 'Semua'
                      : 'All'
                    : getWorkoutCategoryLabel(cat, lang)}
                </button>
              ))}
            </div>
          </div>

          {/* Workout Table */}
          {filteredWorkouts.length === 0 ? (
            <div className="py-10 text-center rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {lang === 'id'
                  ? 'Tidak ada sesi latihan yang cocok dengan filter saat ini.'
                  : 'No workout sessions match the current filter.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredWorkouts.map((wo) => {
                const pace = calculatePaceMetrics(wo.durationMin, wo.distanceKm);
                return (
                  <div
                    key={wo.id}
                    className="py-3.5 flex items-start justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {wo.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{getWorkoutCategoryLabel(wo.category, lang)}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{wo.date}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{wo.source.replace('_', ' ')}</span>
                        {wo.notes ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{wo.notes}</span>
                          </>
                        ) : null}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {wo.durationMin} mnt · {wo.caloriesKcal} kcal
                        </p>
                        {wo.distanceKm ? (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {wo.distanceKm} km
                            {pace.paceMinPerKm ? ` · ${pace.paceMinPerKm}` : ''}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteWorkout(wo.id)}
                        aria-label={`${lang === 'id' ? 'Hapus latihan' : 'Delete workout'} ${wo.title}`}
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
