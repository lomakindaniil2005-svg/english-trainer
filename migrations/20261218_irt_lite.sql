-- Shared item difficulty calibration for the IRT-lite adaptive exercise selector.
CREATE TABLE IF NOT EXISTS skill_difficulty (
  skill_key TEXT PRIMARY KEY,
  difficulty REAL NOT NULL DEFAULT 0 CHECK (difficulty >= -3 AND difficulty <= 3),
  attempts INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
