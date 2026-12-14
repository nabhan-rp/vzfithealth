'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Wind,
} from 'lucide-react';
import type { VzAuthUser } from '@/lib/auth0Config';
import { formatRelativeTime } from '@/lib/i18n';
import {
  BREATHING_PROTOCOLS,
  computeBreathingPhaseAtElapsed,
  evaluateGad7,
  evaluatePhq9,
  GAD7_QUESTIONS,
  getExerciseLabel,
  getSeverityLabel,
  GROUNDING_54321_STEPS,
  PHQ9_QUESTIONS,
  SCREENING_ANSWER_OPTIONS,
  type ScreeningEvaluationResult,
} from '@/lib/mentalHealth';
import type {
  Language,
  MentalScreeningInstrument,
  MentalScreeningRecord,
  MentalSeverityBand,
  MindfulnessSessionLog,
} from '@/lib/types';

interface MentalHealthHubPanelProps {
  lang: Language;
  authUser: VzAuthUser | null;
  screenings: MentalScreeningRecord[];
  sessions: MindfulnessSessionLog[];
  migratedHealthCount: number;
  onRequireAuth: () => void;
  onAddScreening: (record: MentalScreeningRecord) => void;
  onDeleteScreening: (id: string) => void;
  onAddSession: (session: MindfulnessSessionLog) => void;
}

function buildClientRecordId(prefix: string): string {
  return `${prefix}-${Date.now()}`;
}

function getSeverityTextClass(severity: MentalSeverityBand): string {
  switch (severity) {
    case 'minimal':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'mild':
      return 'text-sky-700 dark:text-sky-400';
    case 'moderate':
      return 'text-amber-700 dark:text-amber-400';
    case 'moderately_severe':
    case 'severe':
      return 'text-rose-700 dark:text-rose-400';
  }
}

export function MentalHealthHubPanel({
  lang,
  authUser,
  screenings,
  sessions,
  migratedHealthCount,
  onRequireAuth,
  onAddScreening,
  onDeleteScreening,
  onAddSession,
}: MentalHealthHubPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<'breathing' | 'screening'>('breathing');

  // --- Guided Breathing State (drift-free via Date.now()) ---
  const [protocolId, setProtocolId] = useState<'box_4444' | 'relax_478' | 'resonance_46'>('box_4444');
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [breathSavedNotice, setBreathSavedNotice] = useState<string | null>(null);
  const startTimestampRef = useRef<number | null>(null);
  const baseElapsedRef = useRef<number>(0);

  const activeProtocol = useMemo(
    () => BREATHING_PROTOCOLS.find((p) => p.id === protocolId) ?? BREATHING_PROTOCOLS[0],
    [protocolId]
  );

  useEffect(() => {
    if (!isRunning) return;
    startTimestampRef.current = Date.now();
    const timer = window.setInterval(() => {
      if (startTimestampRef.current === null) return;
      setElapsedMs(baseElapsedRef.current + (Date.now() - startTimestampRef.current));
    }, 100);
    return () => {
      window.clearInterval(timer);
    };
  }, [isRunning]);

  const breathSnapshot = useMemo(
    () => computeBreathingPhaseAtElapsed(activeProtocol, elapsedMs),
    [activeProtocol, elapsedMs]
  );

  const handleToggleBreathing = () => {
    if (isRunning) {
      baseElapsedRef.current = elapsedMs;
      startTimestampRef.current = null;
      setIsRunning(false);
    } else {
      startTimestampRef.current = Date.now();
      setIsRunning(true);
    }
  };

  const handleResetBreathing = (nextProtocolId?: 'box_4444' | 'relax_478' | 'resonance_46') => {
    setIsRunning(false);
    baseElapsedRef.current = 0;
    startTimestampRef.current = null;
    setElapsedMs(0);
    if (nextProtocolId) {
      setProtocolId(nextProtocolId);
    }
  };

  const handleSaveBreathingSession = () => {
    const durationSec = Math.max(10, Math.round(elapsedMs / 1000));
    const cycles = Math.max(1, breathSnapshot.completedCycles);
    onAddSession({
      id: buildClientRecordId('ms'),
      kind: activeProtocol.id,
      completedAt: new Date().toISOString(),
      durationSec,
      cyclesCompleted: cycles,
    });
    handleResetBreathing();
    setBreathSavedNotice(
      lang === 'id'
        ? `Sesi ${activeProtocol.nameId} (${cycles} siklus · ${durationSec} detik) tersimpan.`
        : `${activeProtocol.nameEn} session (${cycles} cycles · ${durationSec}s) saved.`
    );
    window.setTimeout(() => setBreathSavedNotice(null), 4000);
  };

  // --- Grounding 5-4-3-2-1 State ---
  const [groundingChecked, setGroundingChecked] = useState<Record<number, boolean>>({});
  const [groundingNotes, setGroundingNotes] = useState<Record<number, string>>({});
  const [groundingDoneNotice, setGroundingDoneNotice] = useState(false);

  const groundingCompletedCount = GROUNDING_54321_STEPS.filter(
    (s) => Boolean(groundingChecked[s.count]) || (groundingNotes[s.count] ?? '').trim().length > 0
  ).length;

  const handleCompleteGrounding = () => {
    onAddSession({
      id: buildClientRecordId('ms-g'),
      kind: 'grounding_54321',
      completedAt: new Date().toISOString(),
      durationSec: 120,
      cyclesCompleted: 1,
    });
    setGroundingDoneNotice(true);
    setGroundingChecked({});
    setGroundingNotes({});
    window.setTimeout(() => setGroundingDoneNotice(false), 4500);
  };

  // --- PHQ-9 & GAD-7 Screening State ---
  const [instrument, setInstrument] = useState<MentalScreeningInstrument>('phq9');
  const [answersMap, setAnswersMap] = useState<Record<number, 0 | 1 | 2 | 3>>({});
  const [latestResult, setLatestResult] = useState<ScreeningEvaluationResult | null>(null);

  const questions = instrument === 'phq9' ? PHQ9_QUESTIONS : GAD7_QUESTIONS;
  const answeredCount = questions.filter((q) => answersMap[q.index] !== undefined).length;
  const allAnswered = answeredCount === questions.length;

  const handleSwitchInstrument = (next: MentalScreeningInstrument) => {
    setInstrument(next);
    setAnswersMap({});
    setLatestResult(null);
  };

  const handleEvaluateScreening = () => {
    if (!allAnswered) return;
    const orderedAnswers = questions.map((q) => answersMap[q.index] ?? 0);
    const evaluated =
      instrument === 'phq9' ? evaluatePhq9(orderedAnswers) : evaluateGad7(orderedAnswers);
    setLatestResult(evaluated);
    onAddScreening({
      id: buildClientRecordId('scr'),
      instrument,
      completedAt: new Date().toISOString(),
      answers: orderedAnswers,
      totalScore: evaluated.totalScore,
      maxScore: evaluated.maxScore,
      severity: evaluated.severity,
      crisisFlag: evaluated.crisisFlag,
    });
  };

  const totalMindfulnessMinutes = Math.round(
    sessions.reduce((acc, s) => acc + s.durationSec, 0) / 60
  );

  return (
    <div className="space-y-6">
      {/* Privacy & Guest Auto-Link Status Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
          <p className="font-semibold text-slate-900 dark:text-white">
            {authUser
              ? lang === 'id'
                ? `Tersimpan privat pada Akun VZ Anda (${authUser.name})`
                : `Saved privately to your VZ Account (${authUser.name})`
              : lang === 'id'
                ? 'Mode Tamu Aktif — Bebas digunakan tanpa login'
                : 'Guest Mode Active — Free to use without signing in'}
          </p>
          <p>
            {authUser
              ? migratedHealthCount > 0
                ? lang === 'id'
                  ? `${migratedHealthCount} catatan lokal tamu sebelumnya telah otomatis ditautkan ke profil Anda.`
                  : `${migratedHealthCount} previous guest records were automatically linked to your profile.`
                : lang === 'id'
                  ? 'Skor skrining dan isi refleksi bersifat privat dan tidak pernah dibagikan ke linimasa publik.'
                  : 'Screening scores and reflections stay strictly private and are never shared publicly.'
              : lang === 'id'
                ? 'Catatan latihan napas dan skrining tersimpan aman di perangkat ini dan otomatis tertaut saat Anda masuk Akun VZ.'
                : 'Breathing logs and screenings stay locally on this device and automatically link when you sign in with VZ Account.'}
          </p>
        </div>
        {!authUser && (
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'id' ? 'Masuk Akun VZ' : 'Sign In with VZ Account'}
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label={lang === 'id' ? 'Pilih Alat Kesehatan Mental' : 'Select Mental Wellness Tool'}
          className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'breathing'}
            onClick={() => setActiveTab('breathing')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'breathing'
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wind className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">{lang === 'id' ? 'Napas & Grounding' : 'Breathing'}</span>
            <span className="hidden sm:inline">
              {lang === 'id' ? 'Napas & Grounding 5-4-3-2-1' : 'Breathing & 5-4-3-2-1 Grounding'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'screening'}
            onClick={() => setActiveTab('screening')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'screening'
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">PHQ-9 &amp; GAD-7</span>
            <span className="hidden sm:inline">
              {lang === 'id' ? 'Skrining Mandiri PHQ-9 & GAD-7' : 'PHQ-9 & GAD-7 Self-Screening'}
            </span>
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          {sessions.length} {lang === 'id' ? 'sesi tenang' : 'calm sessions'} ·{' '}
          {totalMindfulnessMinutes} {lang === 'id' ? 'mnt' : 'min'} · {screenings.length}{' '}
          {lang === 'id' ? 'skrining' : 'screenings'}
        </p>
      </div>

      {/* TAB 1: GUIDED BREATHING + GROUNDING 5-4-3-2-1 */}
      {activeTab === 'breathing' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Guided Breathing Panel */}
            <section
              aria-labelledby="breathing-heading"
              className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
            >
              <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                  {lang === 'id'
                    ? 'Regulasi Sistem Saraf · Timer Bebas-Drift'
                    : 'Nervous System Regulation · Drift-Free Timer'}
                </p>
                <h2
                  id="breathing-heading"
                  className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
                >
                  {lang === 'id' ? 'Latihan Pernapasan Terpandu' : 'Guided Paced Breathing'}
                </h2>
              </div>

              {/* Protocol selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {BREATHING_PROTOCOLS.map((proto) => {
                  const selected = proto.id === protocolId;
                  return (
                    <button
                      key={proto.id}
                      type="button"
                      onClick={() => handleResetBreathing(proto.id)}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'border-sky-600 dark:border-sky-400 bg-sky-50/60 dark:bg-sky-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <p className="text-xs font-mono font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
                        {proto.ratioLabel}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                        {lang === 'id' ? proto.nameId : proto.nameEn}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {lang === 'id' ? proto.descId : proto.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Breathing Visual Anchor */}
              <div className="pt-6 pb-1 flex flex-col items-center justify-center gap-5 border-t border-slate-100 dark:border-slate-800">
                <div className="relative w-44 h-44 flex items-center justify-center">
                  {prefersReducedMotion ? (
                    <div className="w-36 h-36 rounded-full border-2 border-sky-500/60 dark:border-sky-400/60 bg-sky-50 dark:bg-sky-950/40 flex flex-col items-center justify-center text-center px-3">
                      <span className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                        {breathSnapshot.phaseRemainingSec}s
                      </span>
                      <span className="mt-1 text-xs font-medium text-sky-700 dark:text-sky-300">
                        {lang === 'id'
                          ? breathSnapshot.phase.labelId
                          : breathSnapshot.phase.labelEn}
                      </span>
                    </div>
                  ) : (
                    <>
                      <motion.div
                        aria-hidden="true"
                        animate={{
                          scale: isRunning ? breathSnapshot.phase.targetScale : 1,
                          opacity: isRunning ? 0.25 : 0.14,
                        }}
                        transition={{
                          duration: isRunning ? Math.max(0.8, breathSnapshot.phase.durationSec * 0.85) : 0.3,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="absolute inset-4 rounded-full bg-sky-500 dark:bg-sky-400"
                      />
                      <motion.div
                        animate={{
                          scale: isRunning ? 0.92 + (breathSnapshot.phase.targetScale - 0.86) * 0.45 : 1,
                        }}
                        transition={{
                          duration: isRunning ? Math.max(0.8, breathSnapshot.phase.durationSec * 0.85) : 0.3,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="relative w-36 h-36 rounded-full border-2 border-sky-600/70 dark:border-sky-400/70 bg-white dark:bg-slate-950 flex flex-col items-center justify-center text-center px-3"
                      >
                        <span className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                          {breathSnapshot.phaseRemainingSec}s
                        </span>
                        <span className="mt-1 text-xs font-semibold text-sky-700 dark:text-sky-300 leading-tight">
                          {lang === 'id'
                            ? breathSnapshot.phase.labelId
                            : breathSnapshot.phase.labelEn}
                        </span>
                      </motion.div>
                    </>
                  )}
                </div>

                {/* Phase Steps Indicator */}
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {activeProtocol.phases.map((p, idx) => {
                    const active = idx === breathSnapshot.phaseIndex && isRunning;
                    return (
                      <span
                        key={`${activeProtocol.id}-${idx}`}
                        className={`font-mono tabular-nums ${
                          active
                            ? 'font-bold text-sky-700 dark:text-sky-400 underline underline-offset-4'
                            : ''
                        }`}
                      >
                        {lang === 'id' ? p.labelId : p.labelEn} ({p.durationSec}s)
                      </span>
                    );
                  })}
                </div>

                <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {lang === 'id' ? 'Siklus' : 'Cycle'} {breathSnapshot.cycleIndex} /{' '}
                  {activeProtocol.recommendedCycles} · {lang === 'id' ? 'Durasi' : 'Elapsed'}{' '}
                  {Math.floor(elapsedMs / 1000)}s
                </p>

                {/* Controls */}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleToggleBreathing}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>
                      {isRunning
                        ? lang === 'id'
                          ? 'Jeda'
                          : 'Pause'
                        : elapsedMs > 0
                          ? lang === 'id'
                            ? 'Lanjutkan'
                            : 'Resume'
                          : lang === 'id'
                            ? 'Mulai Latihan'
                            : 'Start Breathing'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleResetBreathing()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{lang === 'id' ? 'Atur Ulang' : 'Reset'}</span>
                  </button>

                  {elapsedMs >= 5000 && (
                    <button
                      type="button"
                      onClick={handleSaveBreathingSession}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>{lang === 'id' ? 'Simpan Sesi' : 'Log Session'}</span>
                    </button>
                  )}
                </div>

                {breathSavedNotice && (
                  <p
                    role="status"
                    className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  >
                    {breathSavedNotice}
                  </p>
                )}
              </div>
            </section>

            {/* Grounding 5-4-3-2-1 Panel */}
            <section
              aria-labelledby="grounding-heading"
              className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                    {lang === 'id' ? 'Redakan Pikiran Berpacu' : 'Calm Racing Thoughts'}
                  </p>
                  <h2
                    id="grounding-heading"
                    className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
                  >
                    {lang === 'id' ? 'Grounding Sensorik 5-4-3-2-1' : '5-4-3-2-1 Sensory Grounding'}
                  </h2>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                  {groundingCompletedCount}/5
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {GROUNDING_54321_STEPS.map((step) => {
                  const isChecked = Boolean(groundingChecked[step.count]);
                  return (
                    <div key={step.count} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) =>
                            setGroundingChecked((prev) => ({
                              ...prev,
                              [step.count]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                        />
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            <span className="font-mono text-sky-700 dark:text-sky-400 mr-1.5">
                              {step.count}.
                            </span>
                            {lang === 'id' ? step.senseId : step.senseEn}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            {lang === 'id' ? step.promptId : step.promptEn}
                          </p>
                        </div>
                      </label>
                      <input
                        type="text"
                        aria-label={`${step.count} ${lang === 'id' ? step.senseId : step.senseEn}`}
                        value={groundingNotes[step.count] ?? ''}
                        onChange={(e) =>
                          setGroundingNotes((prev) => ({ ...prev, [step.count]: e.target.value }))
                        }
                        placeholder={lang === 'id' ? step.placeholderId : step.placeholderEn}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleCompleteGrounding}
                  disabled={groundingCompletedCount === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'id' ? 'Selesaikan Sesi Grounding' : 'Complete Grounding Session'}
                  </span>
                </button>
                {groundingDoneNotice && (
                  <p
                    role="status"
                    className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  >
                    {lang === 'id'
                      ? 'Sesi grounding tercatat. Anda berada di sini, saat ini, dengan aman.'
                      : 'Grounding session logged. You are here, in the present moment.'}
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Relaxation History Strip */}
          <section
            aria-labelledby="mindfulness-history-heading"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
          >
            <h3
              id="mindfulness-history-heading"
              className="text-sm font-semibold text-slate-900 dark:text-white"
            >
              {lang === 'id' ? 'Riwayat Latihan Relaksasi Terbaru' : 'Recent Relaxation Sessions'}
            </h3>
            {sessions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? 'Belum ada sesi latihan tersimpan. Mulai latihan pernapasan atau selesaikan Grounding 5-4-3-2-1 untuk mencatat riwayat pertama Anda.'
                  : 'No relaxation sessions logged yet. Start a breathing cadence or complete 5-4-3-2-1 Grounding to record your first session.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {sessions.slice(0, 8).map((s) => (
                  <div
                    key={s.id}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-slate-900 dark:text-white">
                      {getExerciseLabel(s.kind, lang)}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {s.cyclesCompleted} {lang === 'id' ? 'siklus' : 'cycles'} · {s.durationSec}s ·{' '}
                      {formatRelativeTime(s.completedAt, lang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: PHQ-9 & GAD-7 SELF-SCREENING */}
      {activeTab === 'screening' && (
        <div className="space-y-6">
          <section
            aria-labelledby="screening-heading"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                  {lang === 'id'
                    ? 'Instrumen Refleksi Terstandar · Rentang 2 Minggu Terakhir'
                    : 'Standardized Reflection Tool · Past 2 Weeks'}
                </p>
                <h2
                  id="screening-heading"
                  className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
                >
                  {lang === 'id'
                    ? 'Skrining Mandiri PHQ-9 & GAD-7 (Non-Diagnostik)'
                    : 'PHQ-9 & GAD-7 Self-Screening (Non-Diagnostic)'}
                </h2>
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start">
                <button
                  type="button"
                  onClick={() => handleSwitchInstrument('phq9')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    instrument === 'phq9'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lang === 'id' ? 'PHQ-9 (Suasana Hati)' : 'PHQ-9 (Mood)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchInstrument('gad7')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    instrument === 'gad7'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lang === 'id' ? 'GAD-7 (Kecemasan)' : 'GAD-7 (Anxiety)'}
                </button>
              </div>
            </div>

            {/* Mandatory Non-Diagnostic Disclaimer */}
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" />
              <p>
                {lang === 'id'
                  ? 'Penafian Non-Diagnostik: Skrining PHQ-9 dan GAD-7 ini hanya merupakan alat refleksi awal untuk mengenali pola gejala dalam 2 minggu terakhir, bukan diagnosis medis atau pengganti evaluasi psikolog klinis/psikiater. Hasil disimpan privat di perangkat/akun Anda.'
                  : 'Non-Diagnostic Disclaimer: PHQ-9 and GAD-7 are initial self-reflection checklists for the past 2 weeks, not a clinical diagnosis or substitute for evaluation by a licensed psychologist or psychiatrist. Results stay private to your device/account.'}
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <p>
                  {lang === 'id'
                    ? 'Dalam 2 minggu terakhir, seberapa sering Anda terganggu oleh hal berikut?'
                    : 'Over the last 2 weeks, how often have you been bothered by the following?'}
                </p>
                <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                  {answeredCount}/{questions.length}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {questions.map((q) => {
                  const selectedScore = answersMap[q.index];
                  return (
                    <fieldset key={`${instrument}-${q.index}`} className="py-4 first:pt-1 space-y-2.5">
                      <legend className="text-sm font-medium text-slate-900 dark:text-white leading-snug">
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 mr-2">
                          {String(q.index + 1).padStart(2, '0')}.
                        </span>
                        {lang === 'id' ? q.textId : q.textEn}
                      </legend>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {SCREENING_ANSWER_OPTIONS.map((opt) => {
                          const isSelected = selectedScore === opt.score;
                          return (
                            <button
                              key={opt.score}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() =>
                                setAnswersMap((prev) => ({ ...prev, [q.index]: opt.score }))
                              }
                              className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-sky-600 bg-sky-600 text-white'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                              }`}
                            >
                              <span className="font-mono mr-1.5">{opt.score}</span>
                              <span>{lang === 'id' ? opt.labelId : opt.labelEn}</span>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={handleEvaluateScreening}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-700 text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>
                    {lang === 'id' ? 'Hitung Hasil Refleksi' : 'Compute Reflection Summary'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAnswersMap({});
                    setLatestResult(null);
                  }}
                  className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {lang === 'id' ? 'Reset Jawaban' : 'Clear Answers'}
                </button>
              </div>
            </div>

            {/* Evaluation Result & Automatic Crisis Support Box */}
            {latestResult && (
              <div
                aria-live="polite"
                className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {latestResult.instrument.toUpperCase()} ·{' '}
                      {lang === 'id' ? 'Ringkasan Refleksi Non-Diagnostik' : 'Non-Diagnostic Summary'}
                    </p>
                    <p
                      className={`mt-1 text-lg font-display font-bold ${getSeverityTextClass(
                        latestResult.severity
                      )}`}
                    >
                      {lang === 'id' ? latestResult.labelId : latestResult.labelEn}
                    </p>
                  </div>
                  <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {latestResult.totalScore}
                    <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                      {' '}
                      / {latestResult.maxScore}
                    </span>
                  </p>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {lang === 'id' ? latestResult.guidanceId : latestResult.guidanceEn}
                </p>

                {latestResult.crisisFlag && (
                  <div
                    role="alert"
                    className="p-4 rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 space-y-3"
                  >
                    <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                      {lang === 'id'
                        ? 'Anda Tidak Harus Menghadapi Ini Sendirian — Bantuan Resmi Tersedia Sekarang'
                        : 'You Do Not Have to Carry This Alone — Official Support Is Available Now'}
                    </p>
                    <p className="text-xs text-rose-800 dark:text-rose-200/90 leading-relaxed">
                      {lang === 'id'
                        ? 'Jika Anda merasa sangat kewalahan atau terlintas pikiran menyakiti diri, segera hubungi layanan konseling kesehatan jiwa resmi Kemenkes RI (119 ext. 8 / healing119.id) atau nomor darurat 112.'
                        : 'If you feel overwhelmed or have thoughts of self-harm, please reach out immediately to the official Kemenkes mental health hotline (119 ext. 8 / healing119.id) or emergency line 112.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href="tel:119"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-700 hover:bg-rose-800 text-white transition-colors whitespace-nowrap"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>{lang === 'id' ? 'Hubungi 119 (ext. 8)' : 'Call 119 (ext. 8)'}</span>
                      </a>
                      <a
                        href="https://healing119.id/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-800 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors whitespace-nowrap"
                      >
                        <span>healing119.id</span>
                      </a>
                      <Link
                        href="/directory"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-800 dark:text-rose-300 hover:underline whitespace-nowrap"
                      >
                        <span>
                          {lang === 'id' ? 'Buka Direktori Krisis Lengkap' : 'Open Crisis Directory'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Screening History Timeline */}
          <section
            aria-labelledby="screening-history-heading"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
          >
            <h3
              id="screening-history-heading"
              className="text-sm font-semibold text-slate-900 dark:text-white"
            >
              {lang === 'id' ? 'Riwayat Skrining Pribadi' : 'Private Screening History'}
            </h3>
            {screenings.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? 'Belum ada riwayat skrining PHQ-9 atau GAD-7. Hasil refleksi Anda akan tercatat secara kronologis di sini.'
                  : 'No PHQ-9 or GAD-7 screenings saved yet. Your reflections will appear chronologically here.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {screenings.slice(0, 12).map((rec) => (
                  <div
                    key={rec.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className="font-mono font-bold text-slate-900 dark:text-white uppercase">
                        {rec.instrument}
                      </span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200 font-semibold">
                        {rec.totalScore}/{rec.maxScore}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className={`font-semibold ${getSeverityTextClass(rec.severity)}`}>
                        {getSeverityLabel(rec.severity, lang)}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {formatRelativeTime(rec.completedAt, lang)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteScreening(rec.id)}
                      aria-label={
                        lang === 'id'
                          ? `Hapus riwayat ${rec.instrument.toUpperCase()}`
                          : `Delete ${rec.instrument.toUpperCase()} record`
                      }
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Hapus' : 'Delete'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
