-- VZ Health (health.vz.gay) — Dedicated Cloudflare D1 Schema (binding: DB_HEALTH, database_name: vz_health_db)
-- Isolated 1-app-1-DB shard (10 GB dedicated capacity, APAC region).

CREATE TABLE IF NOT EXISTS recovery_timeline_posts (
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
);
CREATE INDEX IF NOT EXISTS idx_recovery_timeline_created ON recovery_timeline_posts(created_at DESC);

CREATE TABLE IF NOT EXISTS recovery_timeline_replies (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_recovery_replies_post ON recovery_timeline_replies(post_id, created_at ASC);

CREATE TABLE IF NOT EXISTS wellness_checkins (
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
);
CREATE INDEX IF NOT EXISTS idx_wellness_checkins_actor_date ON wellness_checkins(actor_key, checkin_date DESC);

CREATE TABLE IF NOT EXISTS saved_health_feeds (
  actor_key TEXT NOT NULL,
  article_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (actor_key, article_id)
);
CREATE INDEX IF NOT EXISTS idx_saved_health_feeds_actor ON saved_health_feeds(actor_key, saved_at DESC);
