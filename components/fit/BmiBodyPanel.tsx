'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Database, LogIn, Plus, Trash2 } from 'lucide-react';
import type { VzAuthUser } from '@/lib/auth0Config';
import {
  calculateBmi,
  calculateBmr,
  calculateDailyHydrationMl,
  calculateTdee,
} from '@/lib/fitnessEngine';
import { formatInteger, getBmiCategoryLabel } from '@/lib/i18n';
import type {
  ActivityMultiplierKey,
  BiologicalSex,
  BmiLogEntry,
  BmiStandard,
  Language,
} from '@/lib/types';

interface BmiBodyPanelProps {
  lang: Language;
  history: BmiLogEntry[];
  todayWorkoutMinutes: number;
  ambientTempC: number;
  humidityPct: number;
  authUser: VzAuthUser | null;
  migratedBmiCount: number;
  onOpenAccountModal: () => void;
  onAddBmiLog: (entry: BmiLogEntry) => void;
  onDeleteBmiLog: (id: string) => void;
}

export function BmiBodyPanel({
  lang,
  history,
  todayWorkoutMinutes,
  ambientTempC,
  humidityPct,
  authUser,
  migratedBmiCount,
  onOpenAccountModal,
  onAddBmiLog,
  onDeleteBmiLog,
}: BmiBodyPanelProps) {
  const latest = history[0];
  const [weightInput, setWeightInput] = useState(String(latest?.weightKg ?? 67.2));
  const [heightInput, setHeightInput] = useState(String(latest?.heightCm ?? 172));
  const [ageInput, setAgeInput] = useState('27');
  const [waistInput, setWaistInput] = useState(String(latest?.waistCm ?? 79.5));
  const [sex, setSex] = useState<BiologicalSex>('male');
  const [activity, setActivity] = useState<ActivityMultiplierKey>('moderate');
  const [standard, setStandard] = useState<BmiStandard>('asia_pacific');
  const [noteInput, setNoteInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const weightNum = Number(weightInput);
  const heightNum = Number(heightInput);
  const ageNum = Number(ageInput);
  const validInputs =
    Number.isFinite(weightNum) &&
    weightNum >= 20 &&
    weightNum <= 350 &&
    Number.isFinite(heightNum) &&
    heightNum >= 100 &&
    heightNum <= 240;

  const bmiResult = calculateBmi(
    validInputs ? weightNum : 67.2,
    validInputs ? heightNum : 172,
    standard
  );
  const bmr = calculateBmr(
    validInputs ? weightNum : 67.2,
    validInputs ? heightNum : 172,
    Number.isFinite(ageNum) && ageNum >= 14 ? ageNum : 27,
    sex
  );
  const tdee = calculateTdee(bmr, activity);
  const hydrationMl = calculateDailyHydrationMl(
    validInputs ? weightNum : 67.2,
    todayWorkoutMinutes,
    ambientTempC,
    humidityPct
  );

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(weightNum) || weightNum < 20 || weightNum > 350) {
      setFormError(
        lang === 'id'
          ? 'Masukkan berat badan valid antara 20–350 kg.'
          : 'Enter a valid body weight between 20 and 350 kg.'
      );
      return;
    }
    if (!Number.isFinite(heightNum) || heightNum < 100 || heightNum > 240) {
      setFormError(
        lang === 'id'
          ? 'Masukkan tinggi badan valid antara 100–240 cm.'
          : 'Enter a valid height between 100 and 240 cm.'
      );
      return;
    }
    setFormError(null);
    const computed = calculateBmi(weightNum, heightNum, standard);
    const waistNum = Number(waistInput);
    const todayIso = new Date().toISOString().slice(0, 10);

    onAddBmiLog({
      id: `bmi-${Date.now()}`,
      recordedAt: todayIso,
      weightKg: Math.round(weightNum * 10) / 10,
      heightCm: Math.round(heightNum * 10) / 10,
      bmi: computed.bmi,
      standard,
      category: computed.category,
      waistCm: Number.isFinite(waistNum) && waistNum > 40 ? Math.round(waistNum * 10) / 10 : undefined,
      note: noteInput.trim() || undefined,
    });
    setNoteInput('');
  };

  // Build responsive SVG polyline for BMI history (oldest -> newest)
  const chartPoints = [...history].slice(0, 10).reverse();
  const minBmi = Math.min(18, ...chartPoints.map((p) => p.bmi)) - 0.8;
  const maxBmi = Math.max(26, ...chartPoints.map((p) => p.bmi)) + 0.8;
  const chartWidth = 420;
  const chartHeight = 140;

  const polylineCoords = chartPoints
    .map((pt, idx) => {
      const x =
        chartPoints.length === 1
          ? chartWidth / 2
          : 24 + (idx / (chartPoints.length - 1)) * (chartWidth - 48);
      const y =
        chartHeight -
        22 -
        ((pt.bmi - minBmi) / Math.max(1, maxBmi - minBmi)) * (chartHeight - 40);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const categoryColor =
    bmiResult.category === 'normal'
      ? 'text-emerald-700 dark:text-emerald-400'
      : bmiResult.category === 'underweight' || bmiResult.category === 'overweight'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-rose-700 dark:text-rose-400';

  return (
    <section
      id="bmi-section"
      aria-labelledby="bmi-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Kalkulator Komposisi Tubuh & Riwayat IMT'
              : 'Body Composition Calculator & BMI History'}
          </p>
          <h2 id="bmi-heading" className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Pelacak BMI / IMT, BMR & Hidrasi' : 'BMI / IMT, BMR & Hydration Tracker'}
          </h2>
        </div>

        {/* Standard Segmented Control */}
        <div
          role="group"
          aria-label={lang === 'id' ? 'Standar klasifikasi BMI' : 'BMI classification standard'}
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start"
        >
          <button
            type="button"
            onClick={() => setStandard('asia_pacific')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              standard === 'asia_pacific'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'id' ? 'Asia-Pasifik (Kemenkes)' : 'Asia-Pacific'}
          </button>
          <button
            type="button"
            onClick={() => setStandard('who_global')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              standard === 'who_global'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            WHO Global
          </button>
        </div>
      </div>

      {/* Guest IndexedDB & Auth0 Auto-Bind Storage Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-xs">
        {authUser ? (
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {migratedBmiCount > 0
                ? lang === 'id'
                  ? `${migratedBmiCount} catatan BMI lokal (IndexedDB) otomatis ditautkan ke akun ${authUser.name}.`
                  : `${migratedBmiCount} local IndexedDB BMI record(s) automatically bound to ${authUser.name}.`
                : lang === 'id'
                  ? `Tersimpan & tertaut ke akun ${authUser.name} (${authUser.email || 'vz.gay'}).`
                  : `Saved & bound to ${authUser.name} (${authUser.email || 'vz.gay'}).`}
            </span>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                {history.length > 0
                  ? lang === 'id'
                    ? `${history.length} catatan BMI tersimpan lokal di IndexedDB · Masuk untuk menautkan otomatis ke akun vz.gay.`
                    : `${history.length} BMI record(s) saved locally in IndexedDB · Sign in to auto-bind to your vz.gay account.`
                  : lang === 'id'
                    ? 'Akses publik/tamu aktif · Catatan BMI disimpan lokal di IndexedDB dan otomatis ditautkan saat Anda masuk.'
                    : 'Public guest access enabled · BMI logs save locally in IndexedDB and auto-bind once you sign in.'}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenAccountModal}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Masuk untuk Tautkan' : 'Sign In to Bind'}</span>
            </button>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Interactive Calculator & Log Form */}
        <form onSubmit={handleSave} className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="bmi-weight"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Berat Badan (kg)' : 'Weight (kg)'}
              </label>
              <input
                id="bmi-weight"
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                required
              />
            </div>
            <div>
              <label
                htmlFor="bmi-height"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Tinggi Badan (cm)' : 'Height (cm)'}
              </label>
              <input
                id="bmi-height"
                type="number"
                step="0.5"
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                required
              />
            </div>
            <div>
              <label
                htmlFor="bmi-age"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Usia (tahun)' : 'Age (years)'}
              </label>
              <input
                id="bmi-age"
                type="number"
                min={14}
                max={100}
                value={ageInput}
                onChange={(e) => setAgeInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="bmi-waist"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Lingkar Pinggang (cm)' : 'Waist (cm)'}
              </label>
              <input
                id="bmi-waist"
                type="number"
                step="0.5"
                value={waistInput}
                onChange={(e) => setWaistInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="bmi-sex"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Jenis Kelamin (BMR)' : 'Sex (BMR)'}
              </label>
              <select
                id="bmi-sex"
                value={sex}
                onChange={(e) => setSex(e.target.value as BiologicalSex)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="male">{lang === 'id' ? 'Laki-laki' : 'Male'}</option>
                <option value="female">{lang === 'id' ? 'Perempuan' : 'Female'}</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="bmi-activity"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                {lang === 'id' ? 'Tingkat Aktivitas' : 'Activity Level'}
              </label>
              <select
                id="bmi-activity"
                value={activity}
                onChange={(e) => setActivity(e.target.value as ActivityMultiplierKey)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="sedentary">{lang === 'id' ? 'Sedentari (1.2x)' : 'Sedentary (1.2x)'}</option>
                <option value="light">{lang === 'id' ? 'Ringan 1–3x/mgg' : 'Light 1–3x/wk'}</option>
                <option value="moderate">{lang === 'id' ? 'Sedang 3–5x/mgg' : 'Moderate 3–5x/wk'}</option>
                <option value="active">{lang === 'id' ? 'Aktif 6–7x/mgg' : 'Active 6–7x/wk'}</option>
                <option value="athlete">{lang === 'id' ? 'Atlet / 2x sehari' : 'Athlete'}</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="bmi-note"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
            >
              {lang === 'id' ? 'Catatan Progres (opsional)' : 'Progress Note (optional)'}
            </label>
            <input
              id="bmi-note"
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={
                lang === 'id'
                  ? 'Mis. Timbang pagi sebelum sarapan'
                  : 'e.g. Morning fasted weigh-in'
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'id' ? 'Simpan ke Riwayat BMI' : 'Save to BMI History'}</span>
          </button>
        </form>

        {/* Right: Computed Output + Trend Chart */}
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">BMI / IMT</p>
              <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {bmiResult.bmi.toFixed(1)}
              </p>
              <p className={`mt-0.5 text-xs font-semibold ${categoryColor}`}>
                {getBmiCategoryLabel(bmiResult.category, lang)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Rentang Ideal' : 'Healthy Range'}
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                {bmiResult.healthyMinKg}–{bmiResult.healthyMaxKg}
                <span className="text-xs font-normal text-slate-500 ml-1">kg</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {standard === 'asia_pacific' ? '18.5–22.9' : '18.5–24.9'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">BMR / TDEE</p>
              <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatInteger(tdee, lang)}
                <span className="text-xs font-normal text-slate-500 ml-1">kcal</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                BMR {formatInteger(bmr, lang)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Target Hidrasi' : 'Hydration Goal'}
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                {(hydrationMl / 1000).toFixed(2)}
                <span className="text-xs font-normal text-slate-500 ml-1">L</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {hydrationMl} mL/hr
              </p>
            </div>
          </div>

          {/* SVG Trend Line */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Tren BMI / IMT Tercatat' : 'Recorded BMI Trend'}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {history.length} {lang === 'id' ? 'catatan' : 'entries'}
              </span>
            </div>

            {chartPoints.length > 0 ? (
              <div className="rounded-lg bg-slate-50 dark:bg-slate-950/60 p-3">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-36 overflow-visible"
                  role="img"
                  aria-label={lang === 'id' ? 'Grafik tren BMI' : 'BMI trend line chart'}
                >
                  {/* Normal ceiling guideline */}
                  <line
                    x1="16"
                    x2={chartWidth - 16}
                    y1={
                      chartHeight -
                      22 -
                      (((standard === 'asia_pacific' ? 22.9 : 24.9) - minBmi) /
                        Math.max(1, maxBmi - minBmi)) *
                        (chartHeight - 40)
                    }
                    y2={
                      chartHeight -
                      22 -
                      (((standard === 'asia_pacific' ? 22.9 : 24.9) - minBmi) /
                        Math.max(1, maxBmi - minBmi)) *
                        (chartHeight - 40)
                    }
                    stroke="currentColor"
                    strokeDasharray="4 4"
                    className="text-emerald-500/50"
                    strokeWidth="1"
                  />
                  {chartPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-emerald-600 dark:text-emerald-400"
                      points={polylineCoords}
                    />
                  )}
                  {chartPoints.map((pt, idx) => {
                    const x =
                      chartPoints.length === 1
                        ? chartWidth / 2
                        : 24 + (idx / (chartPoints.length - 1)) * (chartWidth - 48);
                    const y =
                      chartHeight -
                      22 -
                      ((pt.bmi - minBmi) / Math.max(1, maxBmi - minBmi)) * (chartHeight - 40);
                    return (
                      <g key={pt.id}>
                        <circle
                          cx={x}
                          cy={y}
                          r="4.5"
                          className="fill-emerald-600 dark:fill-emerald-400 stroke-white dark:stroke-slate-950"
                          strokeWidth="2"
                        />
                        <text
                          x={x}
                          y={y - 10}
                          textAnchor="middle"
                          className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono"
                        >
                          {pt.bmi.toFixed(1)}
                        </text>
                        <text
                          x={x}
                          y={chartHeight - 4}
                          textAnchor="middle"
                          className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono"
                        >
                          {pt.recordedAt.slice(5)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                {lang === 'id'
                  ? 'Belum ada riwayat BMI. Simpan pengukuran pertama Anda.'
                  : 'No BMI history yet. Save your first measurement.'}
              </p>
            )}
          </div>

          {/* History Table */}
          {history.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">{lang === 'id' ? 'Tanggal' : 'Date'}</th>
                    <th className="py-2 px-3 font-medium text-right">{lang === 'id' ? 'Berat' : 'Weight'}</th>
                    <th className="py-2 px-3 font-medium text-right">BMI</th>
                    <th className="py-2 px-3 font-medium">{lang === 'id' ? 'Kategori' : 'Category'}</th>
                    <th className="py-2 pl-3 font-medium text-right">{lang === 'id' ? 'Aksi' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.slice(0, 6).map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {row.recordedAt}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-right text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {row.weightKg.toFixed(1)} kg
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs font-semibold text-right text-slate-900 dark:text-white tabular-nums">
                        {row.bmi.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                        <span>{getBmiCategoryLabel(row.category, lang)}</span>
                        {row.note ? (
                          <span className="text-slate-400 dark:text-slate-500"> · {row.note}</span>
                        ) : null}
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteBmiLog(row.id)}
                          aria-label={`${lang === 'id' ? 'Hapus catatan BMI' : 'Delete BMI entry'} ${row.recordedAt}`}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
