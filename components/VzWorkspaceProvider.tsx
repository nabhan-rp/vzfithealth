'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Activity, ArrowUpRight, Globe, HeartPulse, Moon, Sun } from 'lucide-react';
import { AccountModal } from '@/components/AccountModal';
import { Auth0VzProvider, useAuth0Vz } from '@/components/Auth0ProviderClient';
import { BrandFooter } from '@/components/BrandFooter';
import { TopBar } from '@/components/TopBar';
import { computeAccountStorageChecksum, getGuestOwnerKey } from '@/lib/auth0Config';
import {
  bindGuestBmiLogsToAccount,
  deleteBmiLogFromIdb,
  readBmiLogsFromIdb,
  saveBmiLogToIdb,
} from '@/lib/localBmiIdb';
import { mergeUniqueRecordsById } from '@/lib/mentalHealth';
import {
  findRouteMetaByPath,
  getPortalHomeHref,
  inferPortalFromPathname,
} from '@/lib/routeMap';
import {
  SEED_BMI_HISTORY,
  SEED_CONNECTORS,
  SEED_LOGGED_MEALS,
  SEED_MENTAL_SCREENINGS,
  SEED_MINDFULNESS_SESSIONS,
  SEED_RECOVERY_TIMELINE,
  SEED_SPORTS_TIMELINE,
  SEED_WELLNESS_CHECKINS,
  SEED_WORKOUTS,
} from '@/lib/seedData';
import type {
  BmiLogEntry,
  ConnectorVaultSummary,
  DailyWellnessCheckin,
  EnvironmentReadinessData,
  FitnessConnector,
  HealthFeedsPayload,
  Language,
  LoggedMeal,
  MentalScreeningRecord,
  MindfulnessSessionLog,
  NusantaraMealItem,
  PortalService,
  RecoveryTimelinePost,
  SportsTimelinePost,
  ThemeMode,
  WorkoutEntry,
} from '@/lib/types';

const PREFS_STORAGE_KEY = 'vz_fit_health_prefs_v2';
const GUEST_HEALTH_STORAGE_KEY = 'vz_health_guest_wellness_v1';

interface PersistedPrefs {
  lang?: Language;
  theme?: ThemeMode;
  cityId?: string;
  savedFeedIds?: string[];
}

interface GuestHealthStoragePayload {
  checkins?: DailyWellnessCheckin[];
  mentalScreenings?: MentalScreeningRecord[];
  mindfulnessSessions?: MindfulnessSessionLog[];
}

interface AccountWorkspaceState {
  workouts?: WorkoutEntry[];
  connectors?: FitnessConnector[];
  loggedMeals?: LoggedMeal[];
  sportsPosts?: SportsTimelinePost[];
  recoveryPosts?: RecoveryTimelinePost[];
  checkins?: DailyWellnessCheckin[];
  mentalScreenings?: MentalScreeningRecord[];
  mindfulnessSessions?: MindfulnessSessionLog[];
}

function getAccountStateStorageKey(ownerKey: string): string {
  return `vz_fit_health_account_v2_${ownerKey}`;
}

export interface VzWorkspaceContextValue {
  portal: PortalService;
  requestHostname: string;
  lang: Language;
  theme: ThemeMode;
  setLang: (next: Language) => void;
  setTheme: (next: ThemeMode) => void;
  openAccountModal: () => void;
  syncRootPortalOverride: (portal: PortalService) => void;
  switchPortal: (nextPortal: PortalService) => void;
  getHomeHref: (targetPortal?: PortalService) => string;

  // Environment & RSS (lazy-fetched or server-seeded per page)
  cityId: string;
  envData: EnvironmentReadinessData | null;
  envLoading: boolean;
  seedEnvironment: (data: EnvironmentReadinessData) => void;
  refreshEnvironment: (nextCityId: string) => Promise<void>;

  feedsPayload: HealthFeedsPayload | null;
  feedsLoading: boolean;
  savedFeedIds: string[];
  seedFeeds: (payload: HealthFeedsPayload) => void;
  refreshHealthFeeds: () => Promise<void>;
  toggleSaveFeed: (id: string) => void;

  // VZ Fit Domain State
  bmiHistory: BmiLogEntry[];
  migratedBmiCount: number;
  addBmiLog: (entry: BmiLogEntry) => void;
  deleteBmiLog: (id: string) => void;

  workouts: WorkoutEntry[];
  addWorkout: (entry: WorkoutEntry) => void;
  deleteWorkout: (id: string) => void;

  connectors: FitnessConnector[];
  connectorVaultLoading: boolean;
  toggleConnector: (id: string) => void;
  refreshConnectorVault: () => Promise<void>;
  saveConnectorVars: (
    providerId: FitnessConnector['id'],
    vars: Record<string, string>
  ) => Promise<{ ok: boolean; error?: string; savedCount?: number }>;
  deleteConnectorVar: (
    providerId: FitnessConnector['id'],
    varKey?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  syncConnectorViaWorker: (
    providerId: FitnessConnector['id'],
    xmlOrGpxPayload?: string
  ) => Promise<{
    ok: boolean;
    messageId: string;
    messageEn: string;
    syncedCount: number;
    decryptedVarsUsed: string[];
  }>;

  loggedMeals: LoggedMeal[];
  addMeal: (meal: NusantaraMealItem) => void;
  removeMeal: (id: string) => void;

  sportsPosts: SportsTimelinePost[];
  createSportsPost: (
    draft: Omit<SportsTimelinePost, 'id' | 'createdAt' | 'cheers' | 'cheeredByMe' | 'replies'>
  ) => void;
  toggleSportsCheer: (postId: string) => void;
  addSportsReply: (postId: string, authorName: string, body: string) => void;

  // VZ Health Domain State
  recoveryPosts: RecoveryTimelinePost[];
  createRecoveryPost: (
    draft: Omit<RecoveryTimelinePost, 'id' | 'createdAt' | 'encouragements' | 'myReactions' | 'replies'>
  ) => void;
  reactRecoveryPost: (postId: string, kind: 'semangat' | 'peluk' | 'bangga') => void;
  addRecoveryReply: (
    postId: string,
    authorName: string,
    body: string,
    isAnonymous: boolean
  ) => void;

  checkins: DailyWellnessCheckin[];
  saveCheckin: (entry: DailyWellnessCheckin) => void;
  mentalScreenings: MentalScreeningRecord[];
  addMentalScreening: (record: MentalScreeningRecord) => void;
  deleteMentalScreening: (id: string) => void;
  mindfulnessSessions: MindfulnessSessionLog[];
  addMindfulnessSession: (session: MindfulnessSessionLog) => void;
  migratedHealthCount: number;
}

const VzWorkspaceContext = createContext<VzWorkspaceContextValue | null>(null);

export function useVzWorkspace(): VzWorkspaceContextValue {
  const ctx = useContext(VzWorkspaceContext);
  if (!ctx) {
    throw new Error('useVzWorkspace must be used inside <VzWorkspaceProvider>');
  }
  return ctx;
}

interface VzWorkspaceProviderProps {
  initialPortal: PortalService;
  requestHostname: string;
  children: ReactNode;
}

export function VzWorkspaceProvider({
  initialPortal,
  requestHostname,
  children,
}: VzWorkspaceProviderProps) {
  const pathname = usePathname() || '/';
  const [rootPortalOverride, setRootPortalOverride] = useState<PortalService | null>(null);

  const pathPortal = inferPortalFromPathname(pathname);
  const activePortal: PortalService = pathPortal ?? rootPortalOverride ?? initialPortal;

  return (
    <Auth0VzProvider portal={activePortal}>
      <VzWorkspaceInner
        portal={activePortal}
        requestHostname={requestHostname}
        pathname={pathname}
        onSyncRootPortal={setRootPortalOverride}
      >
        {children}
      </VzWorkspaceInner>
    </Auth0VzProvider>
  );
}

interface VzWorkspaceInnerProps {
  portal: PortalService;
  requestHostname: string;
  pathname: string;
  onSyncRootPortal: (portal: PortalService) => void;
  children: ReactNode;
}

function VzWorkspaceInner({
  portal,
  requestHostname,
  pathname,
  onSyncRootPortal,
  children,
}: VzWorkspaceInnerProps) {
  const router = useRouter();
  const { user: authUser, isLoading: authLoading, authFetch } = useAuth0Vz();

  const [lang, setLang] = useState<Language>('id');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [prefsHydrated, setPrefsHydrated] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const [cityId, setCityId] = useState<string>('jakarta');
  const [envData, setEnvData] = useState<EnvironmentReadinessData | null>(null);
  const [envLoading, setEnvLoading] = useState(false);

  const [feedsPayload, setFeedsPayload] = useState<HealthFeedsPayload | null>(null);
  const [feedsLoading, setFeedsLoading] = useState(false);
  const [savedFeedIds, setSavedFeedIds] = useState<string[]>([]);

  const [bmiHistory, setBmiHistory] = useState<BmiLogEntry[]>(SEED_BMI_HISTORY);
  const [migratedBmiCount, setMigratedBmiCount] = useState(0);
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>(SEED_WORKOUTS);
  const [connectors, setConnectors] = useState<FitnessConnector[]>(SEED_CONNECTORS);
  const [connectorVaultLoading, setConnectorVaultLoading] = useState(false);
  const [loggedMeals, setLoggedMeals] = useState<LoggedMeal[]>(SEED_LOGGED_MEALS);
  const [sportsPosts, setSportsPosts] = useState<SportsTimelinePost[]>(SEED_SPORTS_TIMELINE);
  const [recoveryPosts, setRecoveryPosts] =
    useState<RecoveryTimelinePost[]>(SEED_RECOVERY_TIMELINE);
  const [checkins, setCheckins] = useState<DailyWellnessCheckin[]>(SEED_WELLNESS_CHECKINS);
  const [mentalScreenings, setMentalScreenings] = useState<MentalScreeningRecord[]>(
    SEED_MENTAL_SCREENINGS
  );
  const [mindfulnessSessions, setMindfulnessSessions] = useState<MindfulnessSessionLog[]>(
    SEED_MINDFULNESS_SESSIONS
  );
  const [migratedHealthCount, setMigratedHealthCount] = useState(0);
  const [guestHealthHydrated, setGuestHealthHydrated] = useState(false);

  const mergeVaultSummariesIntoConnectors = useCallback((summaries: ConnectorVaultSummary[]) => {
    const byId = new Map(summaries.map((s) => [s.providerId, s]));
    setConnectors(
      SEED_CONNECTORS.map((seed) => {
        const remote = byId.get(seed.id);
        if (!remote) return seed;
        return {
          ...seed,
          connected: remote.connected,
          lastSyncedAt: remote.lastSyncedAt,
          syncedActivitiesCount: remote.syncedActivitiesCount,
          configuredVars: remote.configuredVars,
          lastSyncStatus: remote.lastSyncStatus ?? null,
          lastSyncMessage: remote.lastSyncMessage ?? null,
        };
      })
    );
  }, []);

  // Hydrate lightweight UI preferences once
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

  // Load BMI & Health/Mental history and auto-bind guest logs when Akun VZ user signs in
  const authOwnerKey = authUser?.ownerKey ?? null;
  const authSub = authUser?.sub ?? null;
  const authCandidatesKey = (authUser?.actorKeyCandidates ?? []).join('|');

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

        let accountCheckins: DailyWellnessCheckin[] = [];
        let accountScreenings: MentalScreeningRecord[] = [];
        let accountSessions: MindfulnessSessionLog[] = [];

        try {
          const extraCandidates = authCandidatesKey ? authCandidatesKey.split('|') : [];
          const candidateKeys = Array.from(new Set([authOwnerKey, ...extraCandidates]));
          let matchedRaw: string | null = null;
          let matchedKey = authOwnerKey;
          for (const key of candidateKeys) {
            const candidateRaw = window.localStorage.getItem(getAccountStateStorageKey(key));
            if (candidateRaw) {
              matchedRaw = candidateRaw;
              matchedKey = key;
              break;
            }
          }
          if (matchedRaw) {
            const parsed = JSON.parse(matchedRaw) as AccountWorkspaceState & {
              _checksum?: string;
            };
            const { _checksum, ...stateOnly } = parsed;
            const expectedChecksum = computeAccountStorageChecksum(
              matchedKey,
              JSON.stringify(stateOnly)
            );
            // Accept either integrity-verified envelope or legacy pre-v0.4.0 envelope
            if (!_checksum || _checksum === expectedChecksum) {
              if (Array.isArray(stateOnly.workouts)) setWorkouts(stateOnly.workouts);
              if (Array.isArray(stateOnly.loggedMeals)) setLoggedMeals(stateOnly.loggedMeals);
              if (Array.isArray(stateOnly.sportsPosts)) setSportsPosts(stateOnly.sportsPosts);
              if (Array.isArray(stateOnly.recoveryPosts)) setRecoveryPosts(stateOnly.recoveryPosts);
              if (Array.isArray(stateOnly.checkins)) accountCheckins = stateOnly.checkins;
              if (Array.isArray(stateOnly.mentalScreenings)) {
                accountScreenings = stateOnly.mentalScreenings;
              }
              if (Array.isArray(stateOnly.mindfulnessSessions)) {
                accountSessions = stateOnly.mindfulnessSessions;
              }
            }
          }

          // Auto-bind local guest check-ins, screenings & mindfulness sessions into Akun VZ
          const guestHealthRaw = window.localStorage.getItem(GUEST_HEALTH_STORAGE_KEY);
          if (guestHealthRaw) {
            const guestHealth = JSON.parse(guestHealthRaw) as GuestHealthStoragePayload;
            const mergedCheckins = mergeUniqueRecordsById(
              accountCheckins,
              Array.isArray(guestHealth.checkins) ? guestHealth.checkins : []
            );
            const mergedScreenings = mergeUniqueRecordsById(
              accountScreenings,
              Array.isArray(guestHealth.mentalScreenings) ? guestHealth.mentalScreenings : []
            );
            const mergedSessions = mergeUniqueRecordsById(
              accountSessions,
              Array.isArray(guestHealth.mindfulnessSessions) ? guestHealth.mindfulnessSessions : []
            );

            accountCheckins = mergedCheckins.merged;
            accountScreenings = mergedScreenings.merged;
            accountSessions = mergedSessions.merged;

            const totalMigrated =
              mergedCheckins.addedCount +
              mergedScreenings.addedCount +
              mergedSessions.addedCount;
            if (totalMigrated > 0 && active) {
              setMigratedHealthCount(totalMigrated);
            }
            window.localStorage.removeItem(GUEST_HEALTH_STORAGE_KEY);
          }
        } catch {
          // ignore storage errors
        }

        if (active) {
          setCheckins(accountCheckins);
          setMentalScreenings(accountScreenings);
          setMindfulnessSessions(accountSessions);
          setGuestHealthHydrated(true);
        }

        // Fetch authenticated user's multi-var encrypted vault summary
        setConnectorVaultLoading(true);
        try {
          const res = await authFetch('/api/connectors/vault', { method: 'GET' });
          if (res.ok && active) {
            const json = (await res.json()) as { connectors?: ConnectorVaultSummary[] };
            if (Array.isArray(json.connectors)) {
              mergeVaultSummariesIntoConnectors(json.connectors);
            }
          }
        } catch {
          // keep local state if offline
        } finally {
          if (active) setConnectorVaultLoading(false);
        }
      } else {
        const guestLogs = await readBmiLogsFromIdb(guestKey);
        if (!active) return;
        setBmiHistory(guestLogs);
        setMigratedBmiCount(0);
        setMigratedHealthCount(0);
        setConnectors(SEED_CONNECTORS);

        try {
          const guestHealthRaw = window.localStorage.getItem(GUEST_HEALTH_STORAGE_KEY);
          if (guestHealthRaw) {
            const parsed = JSON.parse(guestHealthRaw) as GuestHealthStoragePayload;
            setCheckins(Array.isArray(parsed.checkins) ? parsed.checkins : SEED_WELLNESS_CHECKINS);
            setMentalScreenings(
              Array.isArray(parsed.mentalScreenings)
                ? parsed.mentalScreenings
                : SEED_MENTAL_SCREENINGS
            );
            setMindfulnessSessions(
              Array.isArray(parsed.mindfulnessSessions)
                ? parsed.mindfulnessSessions
                : SEED_MINDFULNESS_SESSIONS
            );
          } else {
            setCheckins(SEED_WELLNESS_CHECKINS);
            setMentalScreenings(SEED_MENTAL_SCREENINGS);
            setMindfulnessSessions(SEED_MINDFULNESS_SESSIONS);
          }
        } catch {
          setCheckins(SEED_WELLNESS_CHECKINS);
          setMentalScreenings(SEED_MENTAL_SCREENINGS);
          setMindfulnessSessions(SEED_MINDFULNESS_SESSIONS);
        } finally {
          if (active) setGuestHealthHydrated(true);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [authOwnerKey, authSub, authCandidatesKey, authFetch, mergeVaultSummariesIntoConnectors]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Dynamically sync browser tab favicon (<link rel="icon">) when active portal changes
  useEffect(() => {
    const iconHref = portal === 'health' ? '/favicon-health.svg' : '/favicon-fit.svg';
    let linkEl = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.rel = 'icon';
      linkEl.type = 'image/svg+xml';
      document.head.appendChild(linkEl);
    }
    linkEl.type = 'image/svg+xml';
    linkEl.href = iconHref;
  }, [portal]);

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

  // Persist guest health & mental records locally when not signed in
  useEffect(() => {
    if (authOwnerKey || !guestHealthHydrated) return;
    const guestPayload: GuestHealthStoragePayload = {
      checkins,
      mentalScreenings,
      mindfulnessSessions,
    };
    try {
      window.localStorage.setItem(GUEST_HEALTH_STORAGE_KEY, JSON.stringify(guestPayload));
    } catch {
      // ignore quota error
    }
  }, [authOwnerKey, guestHealthHydrated, checkins, mentalScreenings, mindfulnessSessions]);

  // Persist authenticated user's workspace records scoped strictly to Akun VZ ownerKey with FNV-1a integrity checksum
  useEffect(() => {
    if (!authOwnerKey) return;
    const stateOnly: AccountWorkspaceState = {
      workouts,
      connectors,
      loggedMeals,
      sportsPosts,
      recoveryPosts,
      checkins,
      mentalScreenings,
      mindfulnessSessions,
    };
    const _checksum = computeAccountStorageChecksum(authOwnerKey, JSON.stringify(stateOnly));
    try {
      window.localStorage.setItem(
        getAccountStateStorageKey(authOwnerKey),
        JSON.stringify({ ...stateOnly, _checksum })
      );
    } catch {
      // ignore quota error
    }
  }, [
    authOwnerKey,
    workouts,
    connectors,
    loggedMeals,
    sportsPosts,
    recoveryPosts,
    checkins,
    mentalScreenings,
    mindfulnessSessions,
  ]);

  const seedEnvironment = useCallback((data: EnvironmentReadinessData) => {
    setEnvData((prev) => prev ?? data);
    setCityId((prev) => prev || data.cityId);
  }, []);

  const refreshEnvironment = useCallback(async (nextCityId: string) => {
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
  }, []);

  const seedFeeds = useCallback((payload: HealthFeedsPayload) => {
    setFeedsPayload((prev) => prev ?? payload);
  }, []);

  const refreshHealthFeeds = useCallback(async () => {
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
  }, []);

  const toggleSaveFeed = useCallback((id: string) => {
    setSavedFeedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const addBmiLog = useCallback(
    (entry: BmiLogEntry) => {
      const targetOwnerKey = authOwnerKey ?? getGuestOwnerKey('fit');
      setBmiHistory((prev) => [entry, ...prev]);
      void saveBmiLogToIdb(targetOwnerKey, entry, authSub ?? undefined);
    },
    [authOwnerKey, authSub]
  );

  const deleteBmiLog = useCallback(
    (id: string) => {
      const targetOwnerKey = authOwnerKey ?? getGuestOwnerKey('fit');
      setBmiHistory((prev) => prev.filter((item) => item.id !== id));
      void deleteBmiLogFromIdb(targetOwnerKey, id);
    },
    [authOwnerKey]
  );

  const addWorkout = useCallback(
    (entry: WorkoutEntry) => {
      if (!authUser) {
        setAccountModalOpen(true);
        return;
      }
      setWorkouts((prev) => [entry, ...prev]);
    },
    [authUser]
  );

  const deleteWorkout = useCallback((id: string) => {
    setWorkouts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshConnectorVault = useCallback(async () => {
    if (!authUser) return;
    setConnectorVaultLoading(true);
    try {
      const res = await authFetch('/api/connectors/vault', { method: 'GET' });
      if (res.ok) {
        const json = (await res.json()) as { connectors?: ConnectorVaultSummary[] };
        if (Array.isArray(json.connectors)) {
          mergeVaultSummariesIntoConnectors(json.connectors);
        }
      }
    } catch {
      // ignore network error
    } finally {
      setConnectorVaultLoading(false);
    }
  }, [authFetch, authUser, mergeVaultSummariesIntoConnectors]);

  const saveConnectorVars = useCallback(
    async (
      providerId: FitnessConnector['id'],
      vars: Record<string, string>
    ): Promise<{ ok: boolean; error?: string; savedCount?: number }> => {
      if (!authUser) {
        setAccountModalOpen(true);
        return { ok: false, error: 'Authentication required' };
      }
      setConnectorVaultLoading(true);
      try {
        const res = await authFetch('/api/connectors/vault', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ providerId, vars }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          savedCount?: number;
          connectors?: ConnectorVaultSummary[];
        };
        if (!res.ok || !json.ok) {
          return { ok: false, error: json.error || `HTTP ${res.status}` };
        }
        if (Array.isArray(json.connectors)) {
          mergeVaultSummariesIntoConnectors(json.connectors);
        }
        return { ok: true, savedCount: json.savedCount ?? 0 };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to save encrypted variables',
        };
      } finally {
        setConnectorVaultLoading(false);
      }
    },
    [authFetch, authUser, mergeVaultSummariesIntoConnectors]
  );

  const deleteConnectorVar = useCallback(
    async (
      providerId: FitnessConnector['id'],
      varKey?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!authUser) {
        setAccountModalOpen(true);
        return { ok: false, error: 'Authentication required' };
      }
      setConnectorVaultLoading(true);
      try {
        const qs = new URLSearchParams({ providerId });
        if (varKey) qs.set('varKey', varKey);
        const res = await authFetch(`/api/connectors/vault?${qs.toString()}`, {
          method: 'DELETE',
        });
        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          connectors?: ConnectorVaultSummary[];
        };
        if (!res.ok || !json.ok) {
          return { ok: false, error: json.error || `HTTP ${res.status}` };
        }
        if (Array.isArray(json.connectors)) {
          mergeVaultSummariesIntoConnectors(json.connectors);
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to delete encrypted variable',
        };
      } finally {
        setConnectorVaultLoading(false);
      }
    },
    [authFetch, authUser, mergeVaultSummariesIntoConnectors]
  );

  const syncConnectorViaWorker = useCallback(
    async (
      providerId: FitnessConnector['id'],
      xmlOrGpxPayload?: string
    ): Promise<{
      ok: boolean;
      messageId: string;
      messageEn: string;
      syncedCount: number;
      decryptedVarsUsed: string[];
    }> => {
      if (!authUser) {
        setAccountModalOpen(true);
        return {
          ok: false,
          messageId: 'Silakan masuk dengan Akun VZ terlebih dahulu.',
          messageEn: 'Please sign in with your VZ Account first.',
          syncedCount: 0,
          decryptedVarsUsed: [],
        };
      }

      setConnectorVaultLoading(true);
      try {
        const userWeightKg = bmiHistory[0]?.weightKg ?? 67.2;
        const res = await authFetch('/api/connectors/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            providerId,
            userWeightKg,
            ...(xmlOrGpxPayload ? { xmlOrGpxPayload } : {}),
          }),
        });

        const json = (await res.json()) as {
          ok?: boolean;
          error?: string;
          messageId?: string;
          messageEn?: string;
          syncedWorkouts?: WorkoutEntry[];
          decryptedVarsUsed?: string[];
          connectors?: ConnectorVaultSummary[];
        };

        if (Array.isArray(json.connectors)) {
          mergeVaultSummariesIntoConnectors(json.connectors);
        }

        if (Array.isArray(json.syncedWorkouts) && json.syncedWorkouts.length > 0) {
          setWorkouts((prev) => [...json.syncedWorkouts!, ...prev]);
        }

        return {
          ok: Boolean(res.ok && json.ok),
          messageId:
            json.messageId ||
            json.error ||
            (res.ok ? 'Sinkronisasi konektor selesai.' : `Kode status ${res.status}`),
          messageEn:
            json.messageEn ||
            json.error ||
            (res.ok ? 'Connector sync complete.' : `Status ${res.status}`),
          syncedCount: Array.isArray(json.syncedWorkouts) ? json.syncedWorkouts.length : 0,
          decryptedVarsUsed: Array.isArray(json.decryptedVarsUsed) ? json.decryptedVarsUsed : [],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error';
        return {
          ok: false,
          messageId: `Gagal menjalankan sinkronisasi konektor: ${msg}`,
          messageEn: `Failed to execute connector sync: ${msg}`,
          syncedCount: 0,
          decryptedVarsUsed: [],
        };
      } finally {
        setConnectorVaultLoading(false);
      }
    },
    [authFetch, authUser, bmiHistory, mergeVaultSummariesIntoConnectors]
  );

  const toggleConnector = useCallback(
    (id: string) => {
      if (!authUser) {
        setAccountModalOpen(true);
        return;
      }
      void syncConnectorViaWorker(id as FitnessConnector['id']);
    },
    [authUser, syncConnectorViaWorker]
  );

  const addMeal = useCallback(
    (meal: NusantaraMealItem) => {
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
    },
    [authUser]
  );

  const removeMeal = useCallback((id: string) => {
    setLoggedMeals((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const createSportsPost = useCallback(
    (
      draft: Omit<SportsTimelinePost, 'id' | 'createdAt' | 'cheers' | 'cheeredByMe' | 'replies'>
    ) => {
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
      ]);
    },
    []
  );

  const toggleSportsCheer = useCallback((postId: string) => {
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
    );
  }, []);

  const addSportsReply = useCallback((postId: string, authorName: string, body: string) => {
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
    );
  }, []);

  const createRecoveryPost = useCallback(
    (
      draft: Omit<
        RecoveryTimelinePost,
        'id' | 'createdAt' | 'encouragements' | 'myReactions' | 'replies'
      >
    ) => {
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
      ]);
    },
    []
  );

  const reactRecoveryPost = useCallback(
    (postId: string, kind: 'semangat' | 'peluk' | 'bangga') => {
      setRecoveryPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const current = p.myReactions ?? [];
          const has = current.includes(kind);
          return {
            ...p,
            myReactions: has ? current.filter((k) => k !== kind) : [...current, kind],
            encouragements: {
              ...p.encouragements,
              [kind]: Math.max(0, p.encouragements[kind] + (has ? -1 : 1)),
            },
          };
        })
      );
    },
    []
  );

  const addRecoveryReply = useCallback(
    (postId: string, authorName: string, body: string, isAnonymous: boolean) => {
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
      );
    },
    []
  );

  const saveCheckin = useCallback((entry: DailyWellnessCheckin) => {
    setCheckins((prev) => [entry, ...prev]);
  }, []);

  const addMentalScreening = useCallback((record: MentalScreeningRecord) => {
    setMentalScreenings((prev) => [record, ...prev].slice(0, 60));
  }, []);

  const deleteMentalScreening = useCallback((id: string) => {
    setMentalScreenings((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addMindfulnessSession = useCallback((session: MindfulnessSessionLog) => {
    setMindfulnessSessions((prev) => [session, ...prev].slice(0, 100));
  }, []);

  const getHomeHref = useCallback(
    (targetPortal: PortalService = portal) => getPortalHomeHref(targetPortal, requestHostname),
    [portal, requestHostname]
  );

  const switchPortal = useCallback(
    (nextPortal: PortalService) => {
      const normalizedHost = requestHostname.toLowerCase();
      if (normalizedHost === 'fit.vz.gay' && nextPortal === 'health') {
        window.location.href = 'https://health.vz.gay/';
        return;
      }
      if (normalizedHost === 'health.vz.gay' && nextPortal === 'fit') {
        window.location.href = 'https://fit.vz.gay/';
        return;
      }
      onSyncRootPortal(nextPortal);
      router.push(nextPortal === 'health' ? '/health' : '/');
    },
    [onSyncRootPortal, requestHostname, router]
  );

  const activeRouteMeta = findRouteMetaByPath(pathname);

  const contextValue = useMemo<VzWorkspaceContextValue>(
    () => ({
      portal,
      requestHostname,
      lang,
      theme,
      setLang,
      setTheme,
      openAccountModal: () => setAccountModalOpen(true),
      syncRootPortalOverride: onSyncRootPortal,
      switchPortal,
      getHomeHref,
      cityId,
      envData,
      envLoading,
      seedEnvironment,
      refreshEnvironment,
      feedsPayload,
      feedsLoading,
      savedFeedIds,
      seedFeeds,
      refreshHealthFeeds,
      toggleSaveFeed,
      bmiHistory,
      migratedBmiCount,
      addBmiLog,
      deleteBmiLog,
      workouts,
      addWorkout,
      deleteWorkout,
      connectors,
      connectorVaultLoading,
      toggleConnector,
      refreshConnectorVault,
      saveConnectorVars,
      deleteConnectorVar,
      syncConnectorViaWorker,
      loggedMeals,
      addMeal,
      removeMeal,
      sportsPosts,
      createSportsPost,
      toggleSportsCheer,
      addSportsReply,
      recoveryPosts,
      createRecoveryPost,
      reactRecoveryPost,
      addRecoveryReply,
      checkins,
      saveCheckin,
      mentalScreenings,
      addMentalScreening,
      deleteMentalScreening,
      mindfulnessSessions,
      addMindfulnessSession,
      migratedHealthCount,
    }),
    [
      portal,
      requestHostname,
      lang,
      theme,
      onSyncRootPortal,
      switchPortal,
      getHomeHref,
      cityId,
      envData,
      envLoading,
      seedEnvironment,
      refreshEnvironment,
      feedsPayload,
      feedsLoading,
      savedFeedIds,
      seedFeeds,
      refreshHealthFeeds,
      toggleSaveFeed,
      bmiHistory,
      migratedBmiCount,
      addBmiLog,
      deleteBmiLog,
      workouts,
      addWorkout,
      deleteWorkout,
      connectors,
      connectorVaultLoading,
      toggleConnector,
      refreshConnectorVault,
      saveConnectorVars,
      deleteConnectorVar,
      syncConnectorViaWorker,
      loggedMeals,
      addMeal,
      removeMeal,
      sportsPosts,
      createSportsPost,
      toggleSportsCheer,
      addSportsReply,
      recoveryPosts,
      createRecoveryPost,
      reactRecoveryPost,
      addRecoveryReply,
      checkins,
      saveCheckin,
      mentalScreenings,
      addMentalScreening,
      deleteMentalScreening,
      mindfulnessSessions,
      addMindfulnessSession,
      migratedHealthCount,
    ]
  );

  return (
    <VzWorkspaceContext.Provider value={contextValue}>
      <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
        <TopBar
          portal={portal}
          lang={lang}
          pathname={pathname}
          homeHref={getHomeHref(portal)}
          authUser={authUser}
          authLoading={authLoading}
          onOpenAccountModal={() => setAccountModalOpen(true)}
        />

        {/* Sub-Header Context Strip (VZ Green style: Ecosystem breadcrumb + 2-in-1 Portal Switcher + ID/EN + Light/Dark) */}
        <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <a
                href="https://vz.gay"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                <span>vz.gay</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                /
              </span>
              <div
                role="tablist"
                aria-label={
                  lang === 'id' ? 'Pilih Layanan Subdomain VZ' : 'Select VZ Subdomain Service'
                }
                className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={portal === 'fit'}
                  onClick={() => switchPortal('fit')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    portal === 'fit'
                      ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>fit.vz.gay</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={portal === 'health'}
                  onClick={() => switchPortal('health')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    portal === 'health'
                      ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>health.vz.gay</span>
                </button>
              </div>
              {activeRouteMeta && (
                <span className="hidden lg:inline text-slate-500 dark:text-slate-400">
                  <span aria-hidden="true" className="mr-2 text-slate-300 dark:text-slate-700">
                    /
                  </span>
                  {lang === 'id' ? activeRouteMeta.labelId : activeRouteMeta.labelEn}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label={lang === 'id' ? 'Bahasa' : 'Language'}
                className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <button
                  type="button"
                  aria-pressed={lang === 'id'}
                  onClick={() => setLang('id')}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    lang === 'id'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Globe className="w-3 h-3" />
                  <span>ID</span>
                </button>
                <button
                  type="button"
                  aria-pressed={lang === 'en'}
                  onClick={() => setLang('en')}
                  className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>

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
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {theme === 'light' ? (
                  <Moon className="w-3.5 h-3.5" />
                ) : (
                  <Sun className="w-3.5 h-3.5" />
                )}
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
        </div>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        <BrandFooter
          portal={portal}
          lang={lang}
          homeHref={getHomeHref(portal)}
          onSwitchPortal={switchPortal}
        />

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
    </VzWorkspaceContext.Provider>
  );
}
