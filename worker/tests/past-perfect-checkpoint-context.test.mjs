import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261222_past_perfect_checkpoint_context.sql", import.meta.url),
  "utf8"
);

test("Past Perfect checkpoint makes completion before the audit explicit", () => {
  assert.equal((migration.match(/UPDATE lesson_grammar_questions/g) || []).length, 1);
  assert.match(migration, /WHERE id=36\s+AND lesson_id=44/);
  assert.match(migration, /all the records and filed the summary/);
  assert.match(migration, /completed before the later past event/);
  assert.match(migration, /prompt='By the time the audit began, the team ___ the records\.'/);
  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|lesson_sessions|lesson_session_items)/i);
});
