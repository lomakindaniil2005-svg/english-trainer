import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_dialogue_task_clarity.sql", import.meta.url),
  "utf8"
);

test("deterministic A1/A2 dialogue tasks disclose the constraints used by accepted-answer matching", () => {
  assert.match(migration, /Представься, используя учебное имя Alex/);
  assert.match(migration, /из России или Нидерландов/);
  assert.match(migration, /студент или работаешь в бизнесе/);
  assert.match(migration, /учебное имя Alex Smith/);
  assert.equal((migration.match(/UPDATE dialogue_turns/g) || []).length, 4);
  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|dialogue_sessions)/i);
});
