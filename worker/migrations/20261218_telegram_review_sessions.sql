-- Durable Telegram review sessions. One answer can be claimed only once.
CREATE TABLE IF NOT EXISTS telegram_review_sessions (
  session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chat_id TEXT NOT NULL,
  vocabulary_id INTEGER NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  expected_answer TEXT NOT NULL,
  options_json TEXT NOT NULL,
  user_answer TEXT,
  is_correct INTEGER,
  answered INTEGER NOT NULL DEFAULT 0 CHECK (answered IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  answered_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_telegram_review_user_pending
ON telegram_review_sessions(user_id,chat_id,answered,created_at);
