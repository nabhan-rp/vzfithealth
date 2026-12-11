import type { PortalService } from './types';

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  run(): Promise<unknown>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  exec?(query: string): Promise<unknown>;
}

export interface KvNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface ServiceFetcherLike {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface FitHealthD1Env {
  /** Dedicated D1 database for VZ Fit (fit.vz.gay) — vz_fit_db */
  DB_FIT?: D1DatabaseLike;
  /** Dedicated D1 database for VZ Health (health.vz.gay) — vz_health_db */
  DB_HEALTH?: D1DatabaseLike;
  /** Dedicated Workers KV namespace — FIT_HEALTH_CACHE_KV */
  FIT_HEALTH_CACHE_KV?: KvNamespaceLike;
  /** Optional Worker master key override for AES-256-GCM vault */
  VAULT_MASTER_KEY?: string;
  /** Optional Cloudflare Service Binding to vzaccounts (accounts.vz.gay) */
  VZACCOUNTS?: ServiceFetcherLike;
  /** Shared secret for internal read-only RPC calls from myaccount.vz.gay */
  INTERNAL_RPC_SECRET?: string;
  /** Optional Akun VZ issuer override */
  VZ_ACCOUNTS_ISSUER?: string;
}

export interface ResolvedServiceD1 {
  service: PortalService;
  bindingName: 'DB_FIT' | 'DB_HEALTH';
  databaseName: 'vz_fit_db' | 'vz_health_db';
  db: D1DatabaseLike | null;
}

const FIT_AUTO_DDL_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS bmi_logs (
    id TEXT PRIMARY KEY,
    actor_key TEXT NOT NULL,
    recorded_at TEXT NOT NULL,
    weight_kg REAL NOT NULL,
    height_cm REAL NOT NULL,
    bmi REAL NOT NULL,
    standard TEXT NOT NULL DEFAULT 'asia_pacific',
    category TEXT NOT NULL,
    waist_cm REAL,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_bmi_logs_actor_date ON bmi_logs(actor_key, recorded_at DESC)`,
  `CREATE TABLE IF NOT EXISTS workout_logs (
    id TEXT PRIMARY KEY,
    actor_key TEXT NOT NULL,
    workout_date TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    distance_km REAL,
    elevation_m INTEGER,
    intensity TEXT NOT NULL DEFAULT 'moderate',
    calories_kcal INTEGER NOT NULL,
    avg_heart_rate INTEGER,
    source TEXT NOT NULL DEFAULT 'manual',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_workout_logs_actor_date ON workout_logs(actor_key, workout_date DESC)`,
  `CREATE TABLE IF NOT EXISTS fitness_connectors (
    actor_key TEXT NOT NULL,
    provider_id TEXT NOT NULL,
    connected INTEGER NOT NULL DEFAULT 0,
    last_synced_at TEXT,
    synced_activities_count INTEGER NOT NULL DEFAULT 0,
    last_sync_status TEXT,
    last_sync_message TEXT,
    PRIMARY KEY (actor_key, provider_id)
  )`,
  `CREATE TABLE IF NOT EXISTS user_connector_secrets (
    actor_key TEXT NOT NULL,
    provider_id TEXT NOT NULL,
    var_key TEXT NOT NULL,
    ciphertext_b64 TEXT NOT NULL,
    iv_b64 TEXT NOT NULL,
    masked_preview TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (actor_key, provider_id, var_key)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_connector_secrets_actor ON user_connector_secrets(actor_key, provider_id)`,
  `CREATE TABLE IF NOT EXISTS meal_logs (
    id TEXT PRIMARY KEY,
    actor_key TEXT NOT NULL,
    meal_id TEXT NOT NULL,
    name_id TEXT NOT NULL,
    name_en TEXT NOT NULL,
    calories_kcal INTEGER NOT NULL,
    protein_g REAL NOT NULL,
    carbs_g REAL NOT NULL,
    fat_g REAL NOT NULL,
    carbon_kg_co2e REAL NOT NULL,
    logged_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS sports_timeline_posts (
    id TEXT PRIMARY KEY,
    actor_key TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_handle TEXT NOT NULL,
    topic TEXT NOT NULL,
    metric_summary TEXT,
    body TEXT NOT NULL,
    cheers INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS sports_timeline_replies (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
];

const HEALTH_AUTO_DDL_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS recovery_timeline_posts (
    id TEXT PRIMARY KEY,
    actor_key TEXT NOT NULL,
    author_name TEXT NOT NULL,
    is_anonymous INTEGER NOT NULL DEFAULT 0,
    topic TEXT NOT NULL,
    mood TEXT NOT NULL,
    milestone_label TEXT,
    body TEXT NOT NULL,
    semangat_count INTEGER NOT NULL DEFAULT 0,
    peluk_count INTEGER NOT NULL DEFAULT 0,
    bangga_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_recovery_timeline_created ON recovery_timeline_posts(created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS recovery_timeline_replies (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    is_anonymous INTEGER NOT NULL DEFAULT 0,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_recovery_replies_post ON recovery_timeline_replies(post_id, created_at ASC)`,
  `CREATE TABLE IF NOT EXISTS wellness_checkins (
    id TEXT PRIMARY KEY,
    actor_key TEXT NOT NULL,
    checkin_date TEXT NOT NULL,
    sleep_hours REAL NOT NULL,
    water_glasses INTEGER NOT NULL,
    resting_hr_bpm INTEGER NOT NULL,
    mood_score INTEGER NOT NULL,
    stress_level INTEGER NOT NULL,
    checklist_json TEXT NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_wellness_checkins_actor_date ON wellness_checkins(actor_key, checkin_date DESC)`,
  `CREATE TABLE IF NOT EXISTS saved_health_feeds (
    actor_key TEXT NOT NULL,
    article_id TEXT NOT NULL,
    source_id TEXT NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (actor_key, article_id)
  )`,
];

const initializedDbs = new WeakSet<D1DatabaseLike>();

/**
 * Resolves the active Cloudflare Worker environment bindings when deployed on
 * Cloudflare Workers (`globalThis.__VZ_CF_ENV__`), or returns null in local dev.
 */
export function getRuntimeCloudflareEnv(): FitHealthD1Env | null {
  const g = globalThis as unknown as { __VZ_CF_ENV__?: FitHealthD1Env };
  if (g.__VZ_CF_ENV__) {
    return g.__VZ_CF_ENV__;
  }
  return null;
}

/**
 * Resolves the strictly isolated D1 shard for each service (1 app = 1 DB):
 * - 'fit'    -> DB_FIT (`vz_fit_db`)
 * - 'health' -> DB_HEALTH (`vz_health_db`)
 */
export function resolveServiceD1(
  env: FitHealthD1Env | null | undefined,
  service: PortalService
): ResolvedServiceD1 {
  const effectiveEnv = env ?? getRuntimeCloudflareEnv();
  if (service === 'health') {
    return {
      service: 'health',
      bindingName: 'DB_HEALTH',
      databaseName: 'vz_health_db',
      db: effectiveEnv?.DB_HEALTH ?? null,
    };
  }
  return {
    service: 'fit',
    bindingName: 'DB_FIT',
    databaseName: 'vz_fit_db',
    db: effectiveEnv?.DB_FIT ?? null,
  };
}

/**
 * Zero-Friction Auto-DDL for each isolated service D1 database (pattern matching vzbuilder).
 */
export async function ensureServiceD1Schema(
  db: D1DatabaseLike,
  service: PortalService
): Promise<number> {
  if (initializedDbs.has(db)) return 0;
  const statements =
    service === 'health' ? HEALTH_AUTO_DDL_STATEMENTS : FIT_AUTO_DDL_STATEMENTS;
  for (const sql of statements) {
    await db.prepare(sql).run();
  }
  initializedDbs.add(db);
  return statements.length;
}
