-- VZ Fit (fit.vz.gay) — Dedicated Cloudflare D1 Schema (binding: DB_FIT, database_name: vz_fit_db)
-- Isolated 1-app-1-DB shard (10 GB dedicated capacity, APAC region).

CREATE TABLE IF NOT EXISTS bmi_logs (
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
);
CREATE INDEX IF NOT EXISTS idx_bmi_logs_actor_date ON bmi_logs(actor_key, recorded_at DESC);

CREATE TABLE IF NOT EXISTS workout_logs (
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
);
CREATE INDEX IF NOT EXISTS idx_workout_logs_actor_date ON workout_logs(actor_key, workout_date DESC);

CREATE TABLE IF NOT EXISTS fitness_connectors (
  actor_key TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  connected INTEGER NOT NULL DEFAULT 0,
  last_synced_at TEXT,
  synced_activities_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (actor_key, provider_id)
);

CREATE TABLE IF NOT EXISTS meal_logs (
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
);
CREATE INDEX IF NOT EXISTS idx_meal_logs_actor_date ON meal_logs(actor_key, logged_at DESC);

CREATE TABLE IF NOT EXISTS sports_timeline_posts (
  id TEXT PRIMARY KEY,
  actor_key TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_handle TEXT NOT NULL,
  topic TEXT NOT NULL,
  metric_summary TEXT,
  body TEXT NOT NULL,
  cheers INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sports_timeline_created ON sports_timeline_posts(created_at DESC);

CREATE TABLE IF NOT EXISTS sports_timeline_replies (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sports_replies_post ON sports_timeline_replies(post_id, created_at ASC);
