import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_b1_z_film_wording.sql", import.meta.url),
  "utf8"
);

test("B1 film example uses a natural verb without changing other lesson data", () => {
  assert.match(migration, /lesson_id = 6\s+AND level = 'B1'/);
  assert.match(migration, /The film had already finished when we arrived\./);
  assert.match(migration, /The film had already ended when we arrived\./);
  assert.equal((migration.match(/UPDATE lesson_theory/g) || []).length, 1);
  assert.match(migration, /SET examples_json = replace/);
  assert.doesNotMatch(migration, /UPDATE\s+(vocabulary|users|user_word_progress)/i);
});
