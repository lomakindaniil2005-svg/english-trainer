-- Generalized HLR-inspired memory state for vocabulary and grammar skills.
-- This is an interpretable heuristic baseline, not a trained HLR model.
CREATE TABLE IF NOT EXISTS user_skill_memory (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_key TEXT NOT NULL,
  half_life_hours REAL NOT NULL DEFAULT 24 CHECK (half_life_hours >= 0.25 AND half_life_hours <= 4320),
  attempts INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  wrong INTEGER NOT NULL DEFAULT 0,
  last_practiced_at TEXT,
  next_review_at TEXT,
  last_response_ms INTEGER,
  last_hint_used INTEGER NOT NULL DEFAULT 0,
  estimated_recall REAL NOT NULL DEFAULT 1 CHECK (estimated_recall >= 0 AND estimated_recall <= 1),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, skill_key)
);
CREATE INDEX IF NOT EXISTS idx_user_skill_memory_due
  ON user_skill_memory(user_id, next_review_at);
