# Cloudflare D1 integration tests

The opt-in integration tests send concurrent D1 API batch requests to a disposable database. They test the XP award ledger and mirror, plus atomic lesson-answer claims and their progress, event, HLR-memory, and IRT-lite side effects. They do **not** call a deployed Worker endpoint.

They are skipped unless all three environment variables are present:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `D1_DATABASE_ID`

Prepare a disposable D1 database with the application's `users`, `vocabulary`, `lessons`, `user_word_progress`, `lesson_sessions`, and `lesson_session_items` tables. All D1 migrations are kept in the repository-root `migrations/` directory, which is Wrangler's default D1 migrations directory. Apply the relevant migrations before running:

- `migrations/20261218_xp_awards.sql`
- `migrations/20261218_learning_memory_engine.sql`
- `migrations/20261218_irt_lite.sql`
- `migrations/20261219_session_answer_atomicity.sql`
- `migrations/20261219_irt_learner_state.sql`

Run with `npm test`; the integration file is explicitly included after the normal unit suite. Without credentials, its tests are reported as skipped.

Never point `D1_DATABASE_ID` at production. A temporary isolated database named `english-trainer-atomicity-test-20261219` was created for manual D1 batch/rollback checks on 2026-12-19 and deleted after verification. Those manual checks used representative SQL statements; they did not invoke the deployed Worker endpoint and are not the opt-in integration test suite.
