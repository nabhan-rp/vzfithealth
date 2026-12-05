'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import { Activity, Globe, HeartPulse, Moon, Sun } from 'lucide-react';
import heroFitImg from '@/src/assets/images/hero_vz_fit_runner_1796498484461.jpg';
import heroHealthImg from '@/src/assets/images/hero_vz_health_wellness_1796498486075.jpg';
import { AccountModal } from '@/components/AccountModal';
import { Auth0VzProvider, useAuth0Vz } from '@/components/Auth0ProviderClient';
import { BrandFooter } from '@/components/BrandFooter';
import { EnvironmentReadinessBar } from '@/components/EnvironmentReadinessBar';
import { TopBar } from '@/components/TopBar';
import { BmiBodyPanel } from '@/components/fit/BmiBodyPanel';
import { ConnectorsAndNutritionPanel } from '@/components/fit/ConnectorsAndNutritionPanel';
import { SportsCommunityTimeline } from '@/components/fit/SportsCommunityTimeline';
import { WorkoutHubPanel } from '@/components/fit/WorkoutHubPanel';
import { HealthRssPanel } from '@/components/health/HealthRssPanel';
import { RecoveryTimelinePanel } from '@/components/health/RecoveryTimelinePanel';
import { WellnessCheckinAndDirectory } from '@/components/health/WellnessCheckinAndDirectory';
import { getGuestOwnerKey } from '@/lib/auth0Config';
import { getBmiCategoryLabel } from '@/lib/i18n';
import {
  bindGuestBmiLogsToAccount,
  deleteBmiLogFromIdb,
  readBmiLogsFromIdb,
  saveBmiLogToIdb,
} from '@/lib/localBmiIdb';
import {
  SEED_BMI_HISTORY,
  SEED_CONNECTORS,
  SEED_LOGGED_MEALS,
  SEED_RECOVERY_TIMELINE,
  SEED_SPORTS_TIMELINE,
  SEED_WELLNESS_CHECKINS,
  SEED_WORKOUTS,
} from '@/lib/seedData';
import type {
  BmiLogEntry,
  DailyWellnessCheckin,
  EnvironmentReadinessData,
  FitnessConnector,
  HealthFeedsPayload,
  Language,
  LoggedMeal,
  NusantaraMealItem,
  PortalService,
  RecoveryTimelinePost,
  SportsTimelinePost,
  ThemeMode,
  WorkoutEntry,
} from '@/lib/types';

interface VzFitHealthShellProps {
  initialPortal: PortalService;
  initialEnvironment: EnvironmentReadinessData;
  initialFeeds: HealthFeedsPayload;
}

const PREFS_STORAGE_KEY = 'vz_fit_health_prefs_v2';

interface PersistedPrefs {
  lang?: Language;
  theme?: ThemeMode;
  cityId?: string;
  savedFeedIds?: string[];
}

interface AccountWorkspaceState {
  workouts?: WorkoutEntry[];
  connectors?: FitnessConnector[];
  loggedMeals?: LoggedMeal[];
  sportsPosts?: SportsTimelinePost[];
  recoveryPosts?: RecoveryTimelinePost[];
  checkins?: DailyWellnessCheckin[];
}

function getAccountStateStorageKey(ownerKey: string): string {
  return `vz_fit_health_account_v2_${ownerKey}`;
}

export function VzFitHealthShell({
  initialPortal,
  initialEnvironment,
  initialFeeds,
}: VzFitHealthShellProps) {
  const [portal, setPortal] = useState<PortalService>(initialPortal);

  return (
    <Auth0VzProvider portal={portal}>
      <VzFitHealthWorkspace
        portal={portal}
        onChangePortal={setPortal}
        initialEnvironment={initialEnvironment}
        initialFeeds={initialFeeds}
      />
    </Auth0VzProvider>
  );
}

interface VzFitHealthWorkspaceProps {
  portal: PortalService;
  onChangePortal: (next: PortalService) => void;
  initialEnvironment: EnvironmentReadinessData;
  initialFeeds: HealthFeedsPayload;
}

function VzFitHealthWorkspace({
  portal,
  onChangePortal,
  initialEnvironment,
  initialFeeds,
}: VzFitHealthWorkspaceProps) {
  const { user: authUser, isLoading: authLoading } = useAuth0Vz();

  const [activeSection, setActiveSection] = useState<string>('overview');
  const [lang, setLang] = useState<Language>('id');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [prefsHydrated, setPrefsHydrated] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  // Environment & RSS Server Data
  const [cityId, setCityId] = useState<string>(initialEnvironment.cityId);
  const [envData, setEnvData] = useState<EnvironmentReadinessData>(initialEnvironment);
  const [envLoading, setEnvLoading] = useState(false);

  const [feedsPayload, setFeedsPayload] = useState<HealthFeedsPayload>(initialFeeds);
  const [feedsLoading, setFeedsLoading] = useState(false);
  const [savedFeedIds, setSavedFeedIds] = useState<string[]>([]);

  // Production-empty domain collections (no seeded demo records)
  const [bmiHistory, setBmiHistory] = useState<BmiLogEntry[]>(SEED_BMI_HISTORY);
  const [migratedBmiCount, setMigratedBmiCount] = useState(0);
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>(SEED_WORKOUTS);
  const [connectors, setConnectors] = useState<FitnessConnector[]>(SEED_CONNECTORS);
  const [loggedMeals, setLoggedMeals] = useState<LoggedMeal[]>(SEED_LOGGED_MEALS);
  const [sportsPosts, setSportsPosts] = useState<SportsTimelinePost[]>(SEED_SPORTS_TIMELINE);

  const [recoveryPosts, setRecoveryPosts] =
    useState<RecoveryTimelinePost[]>(SEED_RECOVERY_TIMELINE);
  const [checkins, setCheckins] = useState<DailyWellnessCheckin[]>(SEED_WELLNESS_CHECKINS);

  // Hydrate UI preferences (lang, theme, cityId, saved RSS bookmarks)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PersistedPrefs;
          if (parsed.lang === 'id' || parsed.lang === 'en') setLang(parsed.lang);
          if (parsed.theme === 'light' || parsed.theme === 'dark') setTheme(parsed.theme);
          if (typeof parsed.cityId === 'string' && parsed.cityId) setCityId(parsed.cityId);
          if (Array.isArray(parsed.savedFeedIds)) setSavedFeedIds(parsed.savedFeedIds);
        }
      } catch {
        // ignore storage errors
      } finally {
        if (!cancelled) setPrefsHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load BMI history from IndexedDB (guest mode -> auto-bind to Auth0 account on login)
  const authOwnerKey = authUser?.ownerKey ?? null;
  const authSub = authUser?.sub ?? null;

  useEffect(() => {
    let active = true;
    const guestKey = getGuestOwnerKey('fit');

    (async () => {
      if (authOwnerKey && authSub) {
        const { merged, migratedCount } = await bindGuestBmiLogsToAccount(
          guestKey,
          authOwnerKey,
          authSub
        );
        if (!active) return;
        setBmiHistory(merged);
        if (migratedCount > 0) {
          setMigratedBmiCount(migratedCount);
        }

        // Load authenticated user's persisted account records if present
        try {
          const raw = window.localStorage.getItem(getAccountStateStorageKey(authOwnerKey));
          if (raw) {
            const parsed = JSON.parse(raw) as AccountWorkspaceState;
            if (Array.isArray(parsed.workouts)) setWorkouts(parsed.workouts);
            if (Array.isArray(parsed.connectors) && parsed.connectors.length > 0) {
              setConnectors(parsed.connectors);
            }
            if (Array.isArray(parsed.loggedMeals)) setLoggedMeals(parsed.loggedMeals);
            if (Array.isArray(parsed.sportsPosts)) setSportsPosts(parsed.sportsPosts);
            if (Array.isArray(parsed.recoveryPosts)) setRecoveryPosts(parsed.recoveryPosts);
            if (Array.isArray(parsed.checkins)) setCheckins(parsed.checkins);
          }
        } catch {
          // ignore storage errors
        }
      } else {
        const guestLogs = await readBmiLogsFromIdb(guestKey);
        if (!active) return;
        setBmiHistory(guestLogs);
        setMigratedBmiCount(0);
      }
    })();

    return () => {
      active = false;
    };
  }, [authOwnerKey, authSub]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Persist UI preferences
  useEffect(() => {
    if (!prefsHydrated) return;
    const payload: PersistedPrefs = {
      lang,
      theme,
      cityId,
      savedFeedIds,
    };
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  }, [prefsHydrated, lang, theme, cityId, savedFeedIds]);

  // Persist authenticated user's workspace records scoped strictly to their Auth0 ownerKey
  useEffect(() => {
    if (!authOwnerKey) return;
    const payload: AccountWorkspaceState = {
      workouts,
      connectors,
      loggedMeals,
      sportsPosts,
      recoveryPosts,
      checkins,
    };
    try {
      window.localStorage.setItem(getAccountStateStorageKey(authOwnerKey), JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  }, [authOwnerKey, workouts, connectors, loggedMeals, sportsPosts, recoveryPosts, checkins]);

  const handleAddBmiLog = (entry: BmiLogEntry) => {
    const targetOwnerKey = authOwnerKey ?? getGuestOwnerKey('fit');
    setBmiHistory((prev) => [entry, ...prev]);
    void saveBmiLogToIdb(targetOwnerKey, entry, authSub ?? undefined);
  };

  const handleDeleteBmiLog = (id: string) => {
    const targetOwnerKey = authOwnerKey ?? getGuestOwnerKey('fit');
    setBmiHistory((prev) => prev.filter((item) => item.id !== id));
    void deleteBmiLogFromIdb(targetOwnerKey, id);
  };

  const handleSwitchPortal = (nextPortal: PortalService) => {
    onChangePortal(nextPortal);
    setActiveSection('overview');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('portal', nextPortal);
      url.searchParams.delete('host');
      window.history.replaceState({}, '', url.toString());
      document.title =
        nextPortal === 'fit'
          ? 'VZ Fit — Pelacak BMI/IMT, Workout Harian & Hub Olahraga | fit.vz.gay'
          : 'VZ Health — Portal RSS Kesehatan Resmi & Komunitas Pemulihan | health.vz.gay';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const idMap: Record<string, string> = {
      overview: 'top-workspace',
      bmi: 'bmi-section',
      workouts: 'workouts-section',
      connectors: 'connectors-section',
      community: 'fit-community-section',
      feeds: 'health-rss-section',
      recovery: 'recovery-timeline-section',
      checkin: 'wellness-checkin-section',
      directory: 'directory-section',
    };
    const targetId = idMap[sectionId];
    if (targetId) {
      window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const refreshEnvironment = async (nextCityId: string) => {
    setCityId(nextCityId);
    setEnvLoading(true);
    try {
      const res = await fetch(`/api/environment?city=${encodeURIComponent(nextCityId)}`);
      if (res.ok) {
        const json = (await res.json()) as EnvironmentReadinessData;
        setEnvData(json);
      }
    } catch {
      // keep existing state
    } finally {
      setEnvLoading(false);
    }
  };

  const refreshHealthFeeds = async () => {
    setFeedsLoading(true);
    try {
      const res = await fetch('/api/health-feeds');
      if (res.ok) {
        const json = (await res.json()) as HealthFeedsPayload;
        setFeedsPayload(json);
      }
    } catch {
      // keep existing feeds
    } finally {
      setFeedsLoading(false);
    }
  };

  // Derived KPI metrics
  const latestBmi = bmiHistory[0];
  const userWeightKg = latestBmi?.weightKg ?? 67.2;
  const totalWorkoutMinutes = workouts.reduce((s, w) => s + w.durationMin, 0);
  const totalWorkoutCalories = workouts.reduce((s, w) => s + w.caloriesKcal, 0);
  const connectedCount = connectors.filter((c) => c.connected).length;
  const latestCheckin = checkins[0];

  const todayIso = envData.fetchedAt.slice(0, 10);
  const todayWorkoutMinutes = workouts
    .filter((w) => w.date === todayIso)
    .reduce((s, w) => s + w.durationMin, 0);

  return (
    <div
      id="top-workspace"
      className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100"
    >
      <TopBar
        portal={portal}
        lang={lang}
        activeSection={activeSection}
        authUser={authUser}
        authLoading={authLoading}
        onSelectSection={handleSelectSection}
        onOpenAccountModal={() => setAccountModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {/* Workspace Context Strip: 2-in-1 Subdomain Switcher + Language & Theme Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label={lang === 'id' ? 'Pilih Layanan Subdomain VZ' : 'Select VZ Subdomain Service'}
              className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={portal === 'fit'}
                onClick={() => handleSwitchPortal('fit')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  portal === 'fit'
                    ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>fit.vz.gay</span>
                <span className="hidden sm:inline font-normal opacity-75">· VZ Fit</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={portal === 'health'}
                onClick={() => handleSwitchPortal('health')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  portal === 'health'
                    ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                <span>health.vz.gay</span>
                <span className="hidden sm:inline font-normal opacity-75">· VZ Health</span>
              </button>
            </div>

            <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline">
              {lang === 'id'
                ? 'Monorepo 2-in-1 · 2 database D1 & sesi login terisolasi per subdomain'
                : '2-in-1 Monorepo · 2 isolated D1 databases & per-subdomain sessions'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'id' ? 'en' : 'id'))}
              aria-label={lang === 'id' ? 'Ubah bahasa ke Inggris' : 'Switch language to Indonesian'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'ID' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={
                theme === 'light'
                  ? lang === 'id'
                    ? 'Aktifkan mode gelap'
                    : 'Enable dark mode'
                  : lang === 'id'
                    ? 'Aktifkan mode terang'
                    : 'Enable light mode'
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>
                {theme === 'light'
                  ? lang === 'id'
                    ? 'Gelap'
                    : 'Dark'
                  : lang === 'id'
                    ? 'Terang'
                    : 'Light'}
              </span>
            </button>
          </div>
        </div>

        {/* Hero Section (Balanced 2-Column Split with items-stretch) */}
        <motion.section
          key={portal}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>{portal === 'fit' ? 'fit.vz.gay' : 'health.vz.gay'}</span>
                <span aria-hidden="true"> · </span>
                <span>
                  {portal === 'fit'
                    ? lang === 'id'
                      ? 'Ekosistem Kebugaran & Olahraga VZ'
                      : 'VZ Sports & Fitness Ecosystem'
                    : lang === 'id'
                      ? 'Ekosistem Kesehatan Publik & Pemulihan VZ'
                      : 'VZ Public Health & Recovery Ecosystem'}
                </span>
              </p>

              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight text-balance">
                {portal === 'fit'
                  ? lang === 'id'
                    ? 'Pantau BMI, workout harian, dan kesiapan udara dalam satu hub terpadu.'
                    : 'Track BMI, daily workouts, and outdoor air readiness in one unified hub.'
                  : lang === 'id'
                    ? 'Berita kesehatan resmi terverifikasi dan ruang linimasa pemulihan yang hangat.'
                    : 'Verified official health bulletins and an open peer recovery timeline.'}
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {portal === 'fit'
                  ? lang === 'id'
                    ? 'Kalkulator IMT standar Kemenkes Asia-Pasifik & WHO dapat dipakai bebas oleh tamu (tersimpan di IndexedDB dan otomatis ditautkan saat masuk akun vz.gay), dilengkapi log workout MET, impor .gpx, dan linimasa komunitas.'
                    : 'Asia-Pacific & WHO BMI standards open to guests (saved in IndexedDB and auto-bound upon vz.gay sign-in), paired with MET workout logs, .gpx imports, VZ Green air insights, and an open sports community feed.'
                  : lang === 'id'
                    ? 'Menghimpun umpan RSS langsung dari Kementerian Kesehatan RI, WHO, NIH MedlinePlus, dan CDC — dipadukan dengan linimasa dukungan pemulihan publik beropsi anonim serta check-in kesehatan harian.'
                    : 'Aggregating official RSS feeds from Kemenkes RI, WHO, NIH MedlinePlus, and CDC — paired with a supportive public recovery timeline with anonymous posting and daily wellness check-ins.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  handleSelectSection(portal === 'fit' ? 'bmi' : 'feeds')
                }
                className={`px-5 py-2.5 text-sm font-semibold rounded-lg text-white transition-colors whitespace-nowrap cursor-pointer ${
                  portal === 'fit'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-sky-600 hover:bg-sky-700'
                }`}
              >
                {portal === 'fit'
                  ? lang === 'id'
                    ? 'Hitung & Simpan BMI'
                    : 'Calculate & Log BMI'
                  : lang === 'id'
                    ? 'Baca Berita RSS Resmi'
                    : 'Browse Official Health RSS'}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSelectSection(portal === 'fit' ? 'workouts' : 'recovery')
                }
                className="px-5 py-2.5 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                {portal === 'fit'
                  ? lang === 'id'
                    ? 'Buka Log Workout & Timer'
                    : 'Open Workout Log & Timer'
                  : lang === 'id'
                    ? 'Masuk Linimasa Pemulihan'
                    : 'Open Recovery Timeline'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
            <Image
              src={portal === 'fit' ? heroFitImg : heroHealthImg}
              alt={
                portal === 'fit'
                  ? 'Pelari pagi di lintasan taman kota tropis untuk VZ Fit'
                  : 'Ruang pemulihan tenang bercahaya matahari pagi untuk VZ Health'
              }
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 42vw"
              referrerPolicy="no-referrer"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent flex items-end p-5">
              <div className="text-white space-y-1">
                <p className="text-xs font-mono text-white/80">
                  {portal === 'fit' ? 'fit.vz.gay · VZ Fit' : 'health.vz.gay · VZ Health'}
                </p>
                <p className="text-sm font-semibold leading-snug">
                  {portal === 'fit'
                    ? lang === 'id'
                      ? 'Pemantauan kebugaran presisi dengan data udara real-time'
                      : 'Precision fitness tracking with live environmental readiness'
                    : lang === 'id'
                      ? 'Informasi medis kredibel & dukungan pemulihan tanpa stigma'
                      : 'Credible medical bulletins & stigma-free peer recovery support'}
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Full-Width 4-Column KPI Summary Strip (Directly Below Hero Split) */}
        <section
          aria-label={lang === 'id' ? 'Ringkasan Metrik Utama' : 'Key Metrics Summary'}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {portal === 'fit' ? (
            <>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'BMI / IMT Terakhir' : 'Latest BMI / IMT'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {latestBmi ? latestBmi.bmi.toFixed(1) : '—'}
                </p>
                <p
                  className={`mt-0.5 text-xs font-medium ${
                    !latestBmi
                      ? 'text-slate-500 dark:text-slate-400'
                      : latestBmi.category === 'normal'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : latestBmi.category === 'overweight' || latestBmi.category === 'underweight'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {latestBmi
                    ? getBmiCategoryLabel(latestBmi.category, lang)
                    : lang === 'id'
                      ? 'Belum dicatat'
                      : 'Not logged yet'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Menit Latihan Tercatat' : 'Logged Workout Minutes'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {totalWorkoutMinutes}
                  <span className="text-xs font-normal text-slate-500 ml-1">mnt</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {workouts.length} {lang === 'id' ? 'sesi' : 'sessions'} · {totalWorkoutCalories} kcal
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Konektor Terhubung' : 'Linked Connectors'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {connectedCount} / {connectors.length}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Strava · Google Fit · VZ Green
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Skor Kesiapan Udara' : 'Outdoor Air Readiness'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {envData.readiness.score}/100
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {envData.cityName} · AQI {envData.airQuality.usAqi}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Buletin RSS Resmi' : 'Official RSS Bulletins'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {feedsPayload.items.length}
                </p>
                <p className="mt-0.5 text-xs text-sky-700 dark:text-sky-400 font-medium">
                  {feedsPayload.sources.length} {lang === 'id' ? 'otoritas medis' : 'medical sources'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Kiriman Pemulihan' : 'Recovery Posts'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {recoveryPosts.length}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Linimasa kronologis terbuka' : 'Open peer timeline'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Tidur & Nadi Terakhir' : 'Latest Sleep & HR'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {latestCheckin ? `${latestCheckin.sleepHours}j` : '—'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {latestCheckin
                    ? `${latestCheckin.restingHrBpm} bpm · ${latestCheckin.waterGlasses} gelas`
                    : lang === 'id'
                      ? 'Belum dicatat'
                      : 'Not logged yet'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Indeks Udara Pernapasan' : 'Respiratory Air Index'}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  AQI {envData.airQuality.usAqi}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  PM2.5 {envData.airQuality.pm25} µg/m³ · {envData.cityName}
                </p>
              </div>
            </>
          )}
        </section>

        {/* Shared VZ Green Environmental Intelligence Widget */}
        <EnvironmentReadinessBar
          portal={portal}
          lang={lang}
          cityId={cityId}
          data={envData}
          loading={envLoading}
          onChangeCity={(nextCity) => refreshEnvironment(nextCity)}
          onRefresh={() => refreshEnvironment(cityId)}
        />

        {/* Portal-Specific Primary Modules */}
        {portal === 'fit' ? (
          <div className="space-y-8">
            <BmiBodyPanel
              lang={lang}
              history={bmiHistory}
              todayWorkoutMinutes={todayWorkoutMinutes}
              ambientTempC={envData.weather.temperatureC}
              humidityPct={envData.weather.humidityPct}
              authUser={authUser}
              migratedBmiCount={migratedBmiCount}
              onOpenAccountModal={() => setAccountModalOpen(true)}
              onAddBmiLog={handleAddBmiLog}
              onDeleteBmiLog={handleDeleteBmiLog}
            />

            <WorkoutHubPanel
              lang={lang}
              workouts={workouts}
              userWeightKg={userWeightKg}
              weeklyMinuteGoal={150}
              onAddWorkout={(entry) => {
                if (!authUser) {
                  setAccountModalOpen(true);
                  return;
                }
                setWorkouts((prev) => [entry, ...prev]);
              }}
              onDeleteWorkout={(id) =>
                setWorkouts((prev) => prev.filter((item) => item.id !== id))
              }
            />

            <ConnectorsAndNutritionPanel
              lang={lang}
              connectors={connectors}
              loggedMeals={loggedMeals}
              userWeightKg={userWeightKg}
              onToggleConnector={(id) => {
                if (!authUser) {
                  setAccountModalOpen(true);
                  return;
                }
                setConnectors((prev) =>
                  prev.map((c) =>
                    c.id === id
                      ? {
                          ...c,
                          connected: !c.connected,
                          lastSyncedAt: !c.connected ? new Date().toISOString() : null,
                          syncedActivitiesCount: !c.connected
                            ? Math.max(1, c.syncedActivitiesCount)
                            : 0,
                        }
                      : c
                  )
                );
              }}
              onImportGpxWorkout={(entry) => {
                if (!authUser) {
                  setAccountModalOpen(true);
                  return;
                }
                setWorkouts((prev) => [entry, ...prev]);
              }}
              onAddMeal={(meal: NusantaraMealItem) => {
                if (!authUser) {
                  setAccountModalOpen(true);
                  return;
                }
                setLoggedMeals((prev) => [
                  {
                    id: `lm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    mealId: meal.id,
                    nameId: meal.nameId,
                    nameEn: meal.nameEn,
                    caloriesKcal: meal.caloriesKcal,
                    proteinG: meal.proteinG,
                    carbsG: meal.carbsG,
                    fatG: meal.fatG,
                    carbonKgCo2e: meal.carbonKgCo2e,
                    loggedAt: new Date().toISOString(),
                  },
                  ...prev,
                ]);
              }}
              onRemoveMeal={(id) =>
                setLoggedMeals((prev) => prev.filter((m) => m.id !== id))
              }
            />

            <SportsCommunityTimeline
              lang={lang}
              posts={sportsPosts}
              authUser={authUser}
              onRequireAuth={() => setAccountModalOpen(true)}
              onCreatePost={(draft) =>
                setSportsPosts((prev) => [
                  {
                    ...draft,
                    id: `sp-${Date.now()}`,
                    createdAt: new Date().toISOString(),
                    cheers: 1,
                    cheeredByMe: true,
                    replies: [],
                  },
                  ...prev,
                ])
              }
              onToggleCheer={(postId) =>
                setSportsPosts((prev) =>
                  prev.map((p) => {
                    if (p.id !== postId) return p;
                    const next = !p.cheeredByMe;
                    return {
                      ...p,
                      cheeredByMe: next,
                      cheers: Math.max(0, p.cheers + (next ? 1 : -1)),
                    };
                  })
                )
              }
              onAddReply={(postId, authorName, body) =>
                setSportsPosts((prev) =>
                  prev.map((p) =>
                    p.id === postId
                      ? {
                          ...p,
                          replies: [
                            ...p.replies,
                            {
                              id: `spr-${Date.now()}`,
                              authorName,
                              body,
                              createdAt: new Date().toISOString(),
                            },
                          ],
                        }
                      : p
                  )
                )
              }
            />
          </div>
        ) : (
          <div className="space-y-8">
            <HealthRssPanel
              lang={lang}
              payload={feedsPayload}
              loading={feedsLoading}
              savedIds={savedFeedIds}
              onRefresh={refreshHealthFeeds}
              onToggleSave={(id) =>
                setSavedFeedIds((prev) =>
                  prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                )
              }
            />

            <RecoveryTimelinePanel
              lang={lang}
              posts={recoveryPosts}
              authUser={authUser}
              onRequireAuth={() => setAccountModalOpen(true)}
              onCreatePost={(draft) =>
                setRecoveryPosts((prev) => [
                  {
                    ...draft,
                    id: `rec-${Date.now()}`,
                    createdAt: new Date().toISOString(),
                    encouragements: { semangat: 1, peluk: 0, bangga: 0 },
                    myReactions: ['semangat'],
                    replies: [],
                  },
                  ...prev,
                ])
              }
              onReact={(postId, kind) =>
                setRecoveryPosts((prev) =>
                  prev.map((p) => {
                    if (p.id !== postId) return p;
                    const current = p.myReactions ?? [];
                    const has = current.includes(kind);
                    return {
                      ...p,
                      myReactions: has
                        ? current.filter((k) => k !== kind)
                        : [...current, kind],
                      encouragements: {
                        ...p.encouragements,
                        [kind]: Math.max(0, p.encouragements[kind] + (has ? -1 : 1)),
                      },
                    };
                  })
                )
              }
              onAddReply={(postId, authorName, body, isAnonymous) =>
                setRecoveryPosts((prev) =>
                  prev.map((p) =>
                    p.id === postId
                      ? {
                          ...p,
                          replies: [
                            ...p.replies,
                            {
                              id: `recr-${Date.now()}`,
                              authorName,
                              isAnonymous,
                              body,
                              createdAt: new Date().toISOString(),
                            },
                          ],
                        }
                      : p
                  )
                )
              }
            />

            <WellnessCheckinAndDirectory
              lang={lang}
              checkins={checkins}
              authUser={authUser}
              onRequireAuth={() => setAccountModalOpen(true)}
              onSaveCheckin={(entry) => setCheckins((prev) => [entry, ...prev])}
            />
          </div>
        )}
      </main>

      <BrandFooter portal={portal} lang={lang} onSwitchPortal={handleSwitchPortal} />

      <AccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        portal={portal}
        lang={lang}
        theme={theme}
        setLang={setLang}
        setTheme={setTheme}
        guestBmiCount={!authUser ? bmiHistory.length : 0}
        migratedBmiCount={migratedBmiCount}
      />
    </div>
  );
}
