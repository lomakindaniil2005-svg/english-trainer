import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_b1_reported_speech_nuance.sql", import.meta.url),
  "utf8"
);

test("B1 reported-speech migration clarifies optional backshift and targets one lesson", () => {
  assert.match(migration, /lesson_id = 4\s+AND level = 'B1'/);
  assert.match(migration, /Сдвиг не обязателен/);
  assert.match(migration, /исходное время можно сохранить/);
  assert.equal((migration.match(/UPDATE lesson_theory/g) || []).length, 1);
  assert.doesNotMatch(migration, /UPDATE\s+(vocabulary|users|user_word_progress)/i);
});
