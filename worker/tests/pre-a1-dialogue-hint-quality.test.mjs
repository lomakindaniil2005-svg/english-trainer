import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_pre_a1_dialogue_hint_quality.sql", import.meta.url),
  "utf8"
);
const replacementHints = [...migration.matchAll(/SET hint='([^']+)'/g)].map((match) => match[1]);

test("Pre-A1 hints guide the learner without giving the reply", () => {
  assert.equal(replacementHints.length, 3);
  assert.match(replacementHints[0], /Начни с приветствия/);
  assert.match(replacementHints[1], /вежливую формулу/);
  assert.match(replacementHints[2], /Заверши разговор/);
  assert.doesNotMatch(replacementHints.join(" "), /Hello|Hi|My name is|Nice to meet you|Goodbye|Bye|добавь too/i);
  assert.equal((migration.match(/UPDATE dialogue_turns/g) || []).length, 3);
  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|dialogue_sessions)/i);
});
