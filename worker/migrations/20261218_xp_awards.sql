-- Idempotent XP ledger. The old user_activity table remains the compatibility
-- source for rollback to a Worker revision that predates xp_awards.
CREATE TABLE IF NOT EXISTS xp_awards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  award_key TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  xp_delta INTEGER NOT NULL CHECK (xp_delta > 0),
  metadata_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_xp_awards_user_created
  ON xp_awards(user_id, created_at);

-- Backfill existing awards without changing the old table.
INSERT OR IGNORE INTO xp_awards
  (award_key, user_id, activity_type, xp_delta, metadata_json, created_at)
SELECT
  'legacy:user_activity:' || id,
  user_id,
  activity_type,
  xp_delta,
  metadata_json,
  created_at
FROM user_activity
WHERE xp_delta > 0;
