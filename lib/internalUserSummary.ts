import {
  getRuntimeCloudflareEnv,
  resolveServiceD1,
  type D1DatabaseLike,
  type FitHealthD1Env,
} from './d1Router';
import {
  assertReadOnlyUserSelectSql,
  buildActorKeyCandidatesForService,
  constantTimeEqualString,
  type DualIdentityInput,
} from './vzAccountsAuth';
import type { PortalService } from './types';

export interface UserSummaryHighlight {
  labelId: string;
  labelEn: string;
  value: string;
}

export interface InternalUserSummaryResponse {
  serviceId: PortalService;
  hasActivity: boolean;
  summaryId: string;
  summaryEn: string;
  highlights: UserSummaryHighlight[];
  lastActivityAt: string | null;
}

export interface CountAndTimestampRow {
  cnt?: number | string | null;
  last_at?: string | null;
}

export function resolveInternalRpcSecret(env?: FitHealthD1Env | null): string {
  const runtimeEnv = env ?? getRuntimeCloudflareEnv();
  return (runtimeEnv?.INTERNAL_RPC_SECRET || process.env.INTERNAL_RPC_SECRET || '').trim();
}

export function verifyInternalRpcSecretHeader(
  providedHeader: string | null,
  env?: FitHealthD1Env | null
): boolean {
  const expected = resolveInternalRpcSecret(env);
  if (!expected || !providedHeader) return false;
  return constantTimeEqualString(providedHeader.trim(), expected);
}

export function resolveSummaryServiceId(params: {
  serviceIdParam?: string | null;
  domainParam?: string | null;
}): PortalService | null {
  const rawService = (params.serviceIdParam || '').trim().toLowerCase();
  if (rawService === 'fit') return 'fit';
  if (rawService === 'health') return 'health';
  if (rawService) return null;

  const rawDomain = (params.domainParam || '').trim().toLowerCase();
  if (rawDomain === 'health.vz.gay' || rawDomain.startsWith('health.')) return 'health';
  if (rawDomain === 'fit.vz.gay' || rawDomain.startsWith('fit.')) return 'fit';
  return null;
}

function normalizeIsoOrNull(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString();
}

function pickLatestIso(candidates: Array<string | null | undefined>): string | null {
  let latestMs = -1;
  let latestIso: string | null = null;
  for (const item of candidates) {
    const iso = normalizeIsoOrNull(item);
    if (!iso) continue;
    const ms = Date.parse(iso);
    if (ms > latestMs) {
      latestMs = ms;
      latestIso = iso;
    }
  }
  return latestIso;
}

/**
 * Runs a strictly read-only parameterized COUNT + MAX timestamp query against D1.
 * Guarded by `assertReadOnlyUserSelectSql`. Never mutates or creates tables.
 */
async function runReadOnlyAggregateQuery(
  db: D1DatabaseLike,
  sql: string,
  actorKeys: string[]
): Promise<{ count: number; lastAt: string | null }> {
  assertReadOnlyUserSelectSql(sql);
  try {
    const row = await db
      .prepare(sql)
      .bind(...actorKeys)
      .first<CountAndTimestampRow>();
    const count = Math.max(0, Number(row?.cnt ?? 0) || 0);
    const lastAt = normalizeIsoOrNull(row?.last_at);
    return { count, lastAt };
  } catch {
    // Gracefully return 0 if a table has not been initialized yet (strictly no DDL on read-only path)
    return { count: 0, lastAt: null };
  }
}

/**
 * Computes strictly read-only, privacy-preserving aggregate counts for myaccount.vz.gay.
 * - `serviceId === 'fit'`    -> queries `DB_FIT` (`vz_fit_db`)
 * - `serviceId === 'health'` -> queries `DB_HEALTH` (`vz_health_db`)
 * NEVER returns sensitive medical details, BMI values, mood scores, or free-text notes.
 */
export async function queryReadOnlyUserSummary(params: {
  serviceId: PortalService;
  identity: DualIdentityInput;
  env?: FitHealthD1Env | null;
}): Promise<InternalUserSummaryResponse> {
  const { serviceId, identity, env } = params;
  const actorKeys = buildActorKeyCandidatesForService(identity, serviceId);
  const resolved = resolveServiceD1(env, serviceId);
  const db = resolved.db;

  if (!db || actorKeys.length === 0) {
    return {
      serviceId,
      hasActivity: false,
      summaryId:
        serviceId === 'health'
          ? 'Belum ada catatan kesehatan tercatat'
          : 'Belum ada catatan kebugaran tercatat',
      summaryEn:
        serviceId === 'health'
          ? 'No health check-ins recorded yet'
          : 'No fitness logs recorded yet',
      highlights: [
        { labelId: 'Catatan aktivitas', labelEn: 'Activity logs', value: '0' },
        { labelId: 'Target aktif', labelEn: 'Active goals', value: '0' },
      ],
      lastActivityAt: null,
    };
  }

  const placeholders = actorKeys.map(() => '?').join(', ');

  if (serviceId === 'fit') {
    const [workouts, bmiLogs, mealLogs, activeConnectors] = await Promise.all([
      runReadOnlyAggregateQuery(
        db,
        `SELECT COUNT(*) AS cnt, MAX(created_at) AS last_at FROM workout_logs WHERE actor_key IN (${placeholders})`,
        actorKeys
      ),
      runReadOnlyAggregateQuery(
        db,
        `SELECT COUNT(*) AS cnt, MAX(created_at) AS last_at FROM bmi_logs WHERE actor_key IN (${placeholders})`,
        actorKeys
      ),
      runReadOnlyAggregateQuery(
        db,
        `SELECT COUNT(*) AS cnt, MAX(logged_at) AS last_at FROM meal_logs WHERE actor_key IN (${placeholders})`,
        actorKeys
      ),
      runReadOnlyAggregateQuery(
        db,
        `SELECT COUNT(*) AS cnt, MAX(last_synced_at) AS last_at FROM fitness_connectors WHERE actor_key IN (${placeholders}) AND connected = 1`,
        actorKeys
      ),
    ]);

    const totalFitLogs = workouts.count + bmiLogs.count + mealLogs.count;
    const activeGoals = activeConnectors.count + (bmiLogs.count > 0 ? 1 : 0);
    const hasActivity = totalFitLogs > 0 || activeConnectors.count > 0;
    const lastActivityAt = pickLatestIso([
      workouts.lastAt,
      bmiLogs.lastAt,
      mealLogs.lastAt,
      activeConnectors.lastAt,
    ]);

    return {
      serviceId: 'fit',
      hasActivity,
      summaryId: hasActivity
        ? `${totalFitLogs} catatan kebugaran tercatat`
        : 'Belum ada catatan kebugaran tercatat',
      summaryEn: hasActivity
        ? `${totalFitLogs} fitness logs recorded`
        : 'No fitness logs recorded yet',
      highlights: [
        { labelId: 'Catatan aktivitas', labelEn: 'Activity logs', value: String(totalFitLogs) },
        { labelId: 'Target aktif', labelEn: 'Active goals', value: String(activeGoals) },
      ],
      lastActivityAt,
    };
  }

  // serviceId === 'health' — strictly aggregate counts only, zero medical/note details
  const [checkins, recoveryPosts, savedFeeds] = await Promise.all([
    runReadOnlyAggregateQuery(
      db,
      `SELECT COUNT(*) AS cnt, MAX(created_at) AS last_at FROM wellness_checkins WHERE actor_key IN (${placeholders})`,
      actorKeys
    ),
    runReadOnlyAggregateQuery(
      db,
      `SELECT COUNT(*) AS cnt, MAX(created_at) AS last_at FROM recovery_timeline_posts WHERE actor_key IN (${placeholders})`,
      actorKeys
    ),
    runReadOnlyAggregateQuery(
      db,
      `SELECT COUNT(*) AS cnt, MAX(saved_at) AS last_at FROM saved_health_feeds WHERE actor_key IN (${placeholders})`,
      actorKeys
    ),
  ]);

  const totalHealthLogs = checkins.count + recoveryPosts.count;
  const activeGoals = savedFeeds.count + (checkins.count > 0 ? 1 : 0);
  const hasActivity = totalHealthLogs > 0 || savedFeeds.count > 0;
  const lastActivityAt = pickLatestIso([
    checkins.lastAt,
    recoveryPosts.lastAt,
    savedFeeds.lastAt,
  ]);

  return {
    serviceId: 'health',
    hasActivity,
    summaryId: hasActivity
      ? `${totalHealthLogs} catatan kesehatan tercatat`
      : 'Belum ada catatan kesehatan tercatat',
    summaryEn: hasActivity
      ? `${totalHealthLogs} health check-ins recorded`
      : 'No health check-ins recorded yet',
    highlights: [
      { labelId: 'Catatan aktivitas', labelEn: 'Activity logs', value: String(totalHealthLogs) },
      { labelId: 'Target aktif', labelEn: 'Active goals', value: String(activeGoals) },
    ],
    lastActivityAt,
  };
}
