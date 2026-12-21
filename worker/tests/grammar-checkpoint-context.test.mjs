import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261221_grammar_checkpoint_context.sql", import.meta.url),
  "utf8"
);

test("remaining grammar checkpoints provide decisive context for the target forms", () => {
  assert.equal((migration.match(/UPDATE lesson_grammar_questions/g) || []).length, 2);

  assert.match(migration, /prompt='I ___ at this company since 2020\.'/);
  assert.match(migration, /options_json='\["worked","have worked","work"\]'/);
  assert.match(migration, /correct_answer='have worked'/);
  assert.match(migration, /Since 2020 marks a period continuing up to now/);
  assert.match(migration, /WHERE id=23 AND lesson_id=12\s+AND prompt='I ___ this report already\.'/);

  assert.match(migration, /I watched the whole team leave and lock the office/);
  assert.match(migration, /options_json='\["can''t have","must have","might have"\]'/);
  assert.match(migration, /correct_answer='can''t have'/);
  assert.match(migration, /WHERE id=4\s+AND prompt='The office is empty and the lights are off/);
  assert.match(migration, /nobody stayed inside/);

  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|lesson_sessions|lesson_session_items)/i);
});
