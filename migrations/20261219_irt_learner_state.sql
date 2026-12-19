-- Learner-side IRT-lite ability state, shared across vocabulary and grammar skills.
CREATE TABLE IF NOT EXISTS user_skill_state (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_key TEXT NOT NULL,
  strength REAL NOT NULL DEFAULT 0.5 CHECK (strength >= 0.05 AND strength <= 0.99),
  attempts INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, skill_key)
);

CREATE INDEX IF NOT EXISTS idx_user_skill_state_user_updated
  ON user_skill_state(user_id, updated_at);
