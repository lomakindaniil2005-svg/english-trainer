# Stage 2 D1 atomicity audit — 2026-12-19

## Scope and evidence

- Repository: `lomakindaniil2005-svg/english-trainer`
- Audited ref: `main` at `6ac1376685ba9768471b072b4a97f1e203fcf012`
- Read-only review of `worker/index.js`, `worker/session.js`, `worker/xp.js`, `worker/learning.js`, `worker/session.test.js`, `worker/learning.test.js`, and `package.json`.
- No production database, Worker deployment, secrets, or migrations were touched.
- Existing CI run for the audited commit: 17/17 Node tests passed. This is not a D1 integration/concurrency test.

## Confirmed finding P1: a claimed answer can be permanently left partially processed

In `POST /api/session/answer` (`worker/index.js`), the handler:

1. Reads an unanswered item.
2. Calls `claimLessonAnswer()`, which executes a standalone conditional UPDATE setting `answered=1`.
3. Executes subsequent writes as independent D1 operations: session counters/mistakes, `user_word_progress`, `user_exercise_events`, learning memory, IRT state, and hearts.

If any write after step 2 fails, the answer remains claimed. A retry is rejected because the item is no longer `answered=0`. The user cannot naturally replay the missing progress/memory writes for that answer. This is a partial-commit defect, not merely a theoretical race.

The current `worker/session.test.js` tests only a fake `prepare().run()` implementation and verifies that one of two simulated calls wins. It does not execute D1 SQL, inject a failure after the claim, or assert rollback of the full answer workflow.

## Confirmed finding P1: lesson completion can commit XP/session status while omitting downstream completion records

In `POST /api/session/complete`, `awardXp()` batches the session status update with the XP ledger insert and legacy activity mirror. That batch is atomic. However, after it succeeds, the handler separately writes:

- `lesson_tests` for passed core/test lessons;
- `user_streaks`;
- `daily_assignments`;
- `daily_word_log`;
- the recalculated `daily_assignments.words_completed`.

The handler marks the session completed in the batch before these writes. If a later write fails, a retry sees `status === 'completed'` and returns `already_completed` immediately. The missing completion side effects are not repaired. XP itself is protected against duplicate award, but the whole completion workflow is not atomic/idempotently repairable.

## Verified positive behavior

- `worker/xp.js` places caller-supplied guarded mutations, the `xp_awards` insert, and the `user_activity` mirror in one `DB.batch()`.
- It uses `meta.changes` on the ledger insert to determine whether the award was newly inserted.
- `award_key` is the idempotency key; `INSERT OR IGNORE` prevents duplicate ledger rows when the schema's unique constraint is present.
- The CI run at the audited commit reports 17 passing tests and zero failures.

## What is not yet verified

- No live or local D1 integration tests were run in this audit.
- No fault-injection test has yet been run against the full Worker route.
- The fake concurrent-claim test does not prove D1's actual locking/transaction behavior.
- No production data was inspected; this report makes no claim that any learner's existing records are already inconsistent.

## Required remediation

1. Refactor answer processing so the claim and all database writes for one answer are committed in one D1 batch/transaction. Every dependent write must be gated by the unique claim, not just by an already-answered flag. A robust implementation may add a claim/event identifier with a uniqueness constraint, or move the complete operation into a transactional SQL design. Do not rely on a pre-read followed by independent writes.
2. Refactor lesson completion so session completion, XP ledger/activity, lesson test, streak, and daily progress writes commit atomically; alternatively introduce a durable completion/outbox state and an idempotent repair path that retries unfinished side effects.
3. Add D1-backed integration tests (using an isolated local D1 database) for:
   - concurrent duplicate answer submissions;
   - failure after the answer claim and rollback of all answer effects;
   - concurrent duplicate completion;
   - failure after XP/session transition and successful retry/repair of lesson test, streak, and daily progress;
   - no duplicate XP, activity, test, or daily-word records after retries.
4. Run the full test suite and the D1 integration suite. Keep deployment and production migrations out of this PR until explicitly approved.

## Status

Audit findings documented. No application code changed in this branch. This is a draft audit artifact, not a remediation PR.
