# XP awards integration test

The integration tests issue real concurrent HTTP requests to a disposable Cloudflare D1 database. They are intentionally skipped in CI unless all three environment variables are present:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `D1_DATABASE_ID`

Prepare the disposable database with the application's `users`, `user_activity`, `lesson_sessions`, and `user_word_progress` tables, then apply `worker/migrations/20261218_xp_awards.sql`. The test creates unique test users and sessions and runs two parallel requests for the same lesson and two parallel requests for the same word. It verifies one ledger row and one compatibility `user_activity` row per award key.

Never point `D1_DATABASE_ID` at production. The project test database used during development is named `english-trainer-atomicity-test-20261219`.

The disposable database `english-trainer-atomicity-test-20261219` is isolated from production and was used to verify D1 batch serialization, answer-claim idempotency, and rollback behavior on 2026-12-19. Its schema is a test fixture, not a production backup.
