import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261221_c1_discourse_cohesion_scope.sql", import.meta.url),
  "utf8"
);

test("C1.10 teaches discourse cohesion without duplicating C1.11 concession", () => {
  assert.equal((migration.match(/UPDATE grammar_topics/g) || []).length, 1);
  assert.match(migration, /topic_key='c1_discourse_cohesion'/);
  assert.match(migration, /Продвинутые средства связности и логические переходы/);
  assert.match(migration, /Advanced discourse cohesion and logical transitions/);
  assert.match(migration, /Nevertheless/);
  assert.match(migration, /hence/);
  assert.match(migration, /thereby/);
  assert.match(migration, /conversely/);
  assert.match(migration, /Reference words/);
  assert.match(migration, /notwithstanding, albeit и insofar as изучаются отдельно/);
  assert.match(migration, /WHERE topic_key='c1_discourse_cohesion'\s+AND level='C1'/);
  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|lesson_sessions|lesson_session_items)/i);
});
