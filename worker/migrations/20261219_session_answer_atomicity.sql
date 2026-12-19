-- One-time migration: bind all answer side effects to the atomic claim.
-- The token is retained after a successful answer and cleared only when an
-- incorrect item is deliberately returned to the retry queue.
ALTER TABLE lesson_session_items ADD COLUMN submission_token TEXT;
CREATE INDEX IF NOT EXISTS idx_lesson_items_submission_token
  ON lesson_session_items(submission_token)
  WHERE submission_token IS NOT NULL;
