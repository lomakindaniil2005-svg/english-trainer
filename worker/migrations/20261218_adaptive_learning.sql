-- Additive FSRS state. Existing progress, due dates and history remain intact.
ALTER TABLE user_word_progress ADD COLUMN fsrs_state_json TEXT;
ALTER TABLE user_word_progress ADD COLUMN scheduler_version TEXT NOT NULL DEFAULT 'legacy-v1';

CREATE INDEX IF NOT EXISTS idx_user_word_progress_user_due
ON user_word_progress(user_id, next_review_at);
