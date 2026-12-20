-- Monotonic compare-and-set version for every dialogue answer attempt.
-- Stale concurrent submissions cannot write duplicate attempts or IRT events.
ALTER TABLE dialogue_sessions ADD COLUMN attempt_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE dialogue_sessions ADD COLUMN last_submission_token TEXT;
