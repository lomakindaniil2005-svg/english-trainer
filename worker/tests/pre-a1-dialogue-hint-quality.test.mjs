import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_pre_a1_dialogue_hint_quality.sql", import.meta.url),
  "utf8"
);

test("Pre-A1 hints guide the learner without giving the reply", () => {
  assert.match(migration, /Начни с приветствия/);
  assert.match(migration, /вежливую формулу/);
  assert.match(migration, /Заверши разговор/);
  assert.doesNotMatch(migration, /Hello или Hi/);
  assert.doesNotMatch(migration, /Nice to meet you и добавь too/);
  assert.doesNotMatch(migration, /Goodbye или Bye/);
  assert.equal((migration.match(/UPDATE dialogue_turns/g) || []).length, 3);
  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|dialogue_sessions)/i);
});
