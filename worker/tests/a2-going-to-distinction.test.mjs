import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_a2_going_to_distinction.sql", import.meta.url),
  "utf8"
);

test("A2 lesson 34 distinguishes future going to from going to a place", () => {
  assert.match(migration, /lesson_id = 34\s+AND level = 'A2'/);
  assert.match(migration, /be going to \+ verb/);
  assert.match(migration, /I am going to visit London/);
  assert.match(migration, /I am going to London/);
  assert.match(migration, /Present Continuous от go/);
  assert.equal((migration.match(/UPDATE lesson_theory/g) || []).length, 1);
  assert.match(migration, /SET common_errors_json = replace/);
  assert.doesNotMatch(migration, /UPDATE\s+(vocabulary|users|user_word_progress)/i);
});
