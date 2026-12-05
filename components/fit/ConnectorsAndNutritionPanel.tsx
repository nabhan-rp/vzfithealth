'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Leaf,
  Link2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  calculateWorkoutCalories,
  parseGpxXml,
  summarizeMeals,
} from '@/lib/fitnessEngine';
import { NUSANTARA_MEAL_CATALOG, SAMPLE_GPX_TRACK } from '@/lib/seedData';
import type {
  FitnessConnector,
  Language,
  LoggedMeal,
  NusantaraMealItem,
  WorkoutEntry,
} from '@/lib/types';

interface ConnectorsAndNutritionPanelProps {
  lang: Language;
  connectors: FitnessConnector[];
  loggedMeals: LoggedMeal[];
  userWeightKg: number;
  onToggleConnector: (id: FitnessConnector['id']) => void;
  onImportGpxWorkout: (entry: WorkoutEntry) => void;
  onAddMeal: (meal: NusantaraMealItem) => void;
  onRemoveMeal: (id: string) => void;
}

export function ConnectorsAndNutritionPanel({
  lang,
  connectors,
  loggedMeals,
  userWeightKg,
  onToggleConnector,
  onImportGpxWorkout,
  onAddMeal,
  onRemoveMeal,
}: ConnectorsAndNutritionPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [gpxFeedback, setGpxFeedback] = useState<{
    tone: 'ok' | 'err';
    message: string;
  } | null>(null);

  const mealSummary = summarizeMeals(loggedMeals);

  const ingestGpxString = (xmlText: string, sourceLabel: string) => {
    const parsed = parseGpxXml(xmlText);
    if (!parsed) {
      setGpxFeedback({
        tone: 'err',
        message:
          lang === 'id'
            ? 'Berkas GPX tidak memuat minimal 2 titik koordinat <trkpt> yang valid.'
            : 'GPX file does not contain at least 2 valid <trkpt> trackpoints.',
      });
      return;
    }

    const kcal = calculateWorkoutCalories('running', 'moderate', parsed.durationMin, userWeightKg);
    onImportGpxWorkout({
      id: `wo-gpx-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      title: parsed.trackName,
      category: 'running',
      durationMin: parsed.durationMin,
      distanceKm: parsed.distanceKm,
      elevationM: parsed.elevationGainM,
      intensity: 'moderate',
      caloriesKcal: kcal,
      source: 'gpx_import',
      notes: `${sourceLabel} · ${parsed.pointCount} titik GPS · +${parsed.elevationGainM}m elevasi`,
    });

    setGpxFeedback({
      tone: 'ok',
      message:
        lang === 'id'
          ? `Berhasil mengimpor "${parsed.trackName}" (${parsed.distanceKm} km, ${parsed.durationMin} mnt, +${parsed.elevationGainM}m) ke Log Latihan.`
          : `Imported "${parsed.trackName}" (${parsed.distanceKm} km, ${parsed.durationMin} min, +${parsed.elevationGainM}m) to Workout Log.`,
    });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      ingestGpxString(text, file.name);
    } catch {
      setGpxFeedback({
        tone: 'err',
        message:
          lang === 'id' ? 'Gagal membaca berkas GPX dari perangkat.' : 'Failed to read GPX file.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section
      id="connectors-section"
      aria-labelledby="connectors-heading"
      className="space-y-8"
    >
      {/* Part 1: External Trackers & GPX Import Hub */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? '1 Akun VZ · Sinkronisasi Konektor Wearable & Impor GPX'
                : 'Unified VZ Account · Wearable Sync & GPX Track Importer'}
            </p>
            <h2
              id="connectors-heading"
              className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              {lang === 'id'
                ? 'Hub Konektor Aplikasi Olahraga & Perangkat'
                : 'External Fitness & Wearable Connectors Hub'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".gpx,application/gpx+xml,text/xml"
              onChange={handleFileChange}
              className="hidden"
              id="gpx-upload-input"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Impor Berkas .GPX' : 'Import .GPX File'}</span>
            </button>
            <button
              type="button"
              onClick={() => ingestGpxString(SAMPLE_GPX_TRACK, 'Sample GPX')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{lang === 'id' ? 'Uji Contoh GPX Senayan' : 'Load Sample GPX Track'}</span>
            </button>
          </div>
        </div>

        {gpxFeedback && (
          <div
            role="status"
            className={`px-4 py-3 rounded-lg text-xs font-medium ${
              gpxFeedback.tone === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
            }`}
          >
            {gpxFeedback.message}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {connectors.map((conn) => (
            <div
              key={conn.id}
              className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {conn.name}
                  </h3>
                  <span
                    className={`text-xs font-semibold ${
                      conn.connected
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {conn.connected
                      ? lang === 'id'
                        ? 'Terhubung'
                        : 'Linked'
                      : lang === 'id'
                        ? 'Belum terhubung'
                        : 'Disconnected'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{conn.protocol}</p>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  {conn.capabilities.join(' · ')}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {conn.connected
                    ? `${conn.syncedActivitiesCount} ${lang === 'id' ? 'aktivitas' : 'activities'}`
                    : conn.oauthReadyEnvVar}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleConnector(conn.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    conn.connected
                      ? 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90'
                  }`}
                >
                  {conn.connected ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{lang === 'id' ? 'Putuskan' : 'Disconnect'}</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Hubungkan' : 'Connect'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Part 2: Nusantara Macro Nutrition + VZ Green Diet Carbon Synergy */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? 'Sinergi Gizi Nusantara & Emisi Pangan VZ Green'
                : 'Nusantara Nutrition & VZ Green Food Carbon Synergy'}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              {lang === 'id'
                ? 'Asupan Makro Harian & Jejak Karbon Menu'
                : 'Daily Macro Intake & Meal Carbon Footprint'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
            <span>
              <strong className="text-slate-900 dark:text-white">{mealSummary.totalKcal}</strong> kcal
            </span>
            <span aria-hidden="true">·</span>
            <span>P {mealSummary.totalProteinG}g</span>
            <span aria-hidden="true">·</span>
            <span>C {mealSummary.totalCarbsG}g</span>
            <span aria-hidden="true">·</span>
            <span>F {mealSummary.totalFatG}g</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
              <Leaf className="w-3.5 h-3.5" />
              {mealSummary.totalCarbonKg.toFixed(2)} kg CO₂e
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {NUSANTARA_MEAL_CATALOG.map((meal) => (
              <div
                key={meal.id}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {lang === 'id' ? meal.nameId : meal.nameEn}
                  </p>
                  <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {meal.caloriesKcal} kcal · P {meal.proteinG}g · {meal.carbonKgCo2e} kg CO₂e
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddMeal(meal)}
                  aria-label={`${lang === 'id' ? 'Tambah menu' : 'Add meal'} ${lang === 'id' ? meal.nameId : meal.nameEn}`}
                  className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-emerald-600 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Menu Tercatat Hari Ini' : 'Logged Meals Today'}
            </h3>
            {loggedMeals.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                {lang === 'id'
                  ? 'Belum ada menu dicatat. Klik tombol + di sebelah kiri untuk menghitung kalori dan emisi pangan.'
                  : 'No meals logged yet. Click + to track macros and food carbon footprint.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {loggedMeals.map((lm) => (
                  <div key={lm.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {lang === 'id' ? lm.nameId : lm.nameEn}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {lm.caloriesKcal} kcal · P {lm.proteinG}g · {lm.carbonKgCo2e} kg CO₂e
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveMeal(lm.id)}
                      aria-label={`${lang === 'id' ? 'Hapus menu' : 'Remove meal'} ${lm.nameId}`}
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
