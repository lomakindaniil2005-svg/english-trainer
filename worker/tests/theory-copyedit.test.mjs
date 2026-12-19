import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261219_a1_a2_theory_copyedit.sql", import.meta.url),
  "utf8"
);

test("A1/A2 theory copy-edit targets only the two audited explanations", () => {
  assert.match(migration, /lesson_id = 30\s+AND level = 'A1'/);
  assert.match(migration, /lesson_id = 34\s+AND level = 'A2'/);
  assert.match(migration, /В вопросах-предложениях и просьбах some тоже возможно/);
  assert.match(migration, /для договорённости можно использовать Present Continuous/);
  assert.equal((migration.match(/UPDATE lesson_theory/g) || []).length, 2);
  assert.doesNotMatch(migration, /UPDATE\s+(vocabulary|users|user_word_progress)/i);
});
