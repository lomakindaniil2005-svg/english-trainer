import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_pre_a1_c2_dialogue_coverage.sql", import.meta.url),
  "utf8"
);

test("dialogue coverage includes a scaffolded Pre-A1 entry scenario", () => {
  assert.match(migration, /'pre_a1_basic_contact','PRE-A1'/);
  assert.match(migration, /'pre_a1_basic_contact',4,'Sam'/);
  assert.match(migration, /Сопоставь количественный результат/);
  assert.equal((migration.match(/INSERT OR IGNORE INTO dialogue_scenarios/g) || []).length, 1);
  assert.doesNotMatch(migration, /c2_complex_mediation/);
  assert.equal((migration.match(/INSERT OR IGNORE INTO dialogue_turns/g) || []).length, 1);
  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|dialogue_sessions)/i);
});
