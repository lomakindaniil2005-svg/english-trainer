import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261221_c1_register_collocation_focus.sql", import.meta.url),
  "utf8"
);

test("C1.12 teaches register and collocation instead of repeating C1.9 hedging", () => {
  assert.equal((migration.match(/UPDATE grammar_topics/g) || []).length, 1);
  assert.equal((migration.match(/UPDATE lesson_theory/g) || []).length, 1);
  assert.equal((migration.match(/UPDATE lesson_grammar_questions/g) || []).length, 1);

  assert.match(migration, /topic_key='c1_register_collocation_stance'/);
  assert.match(migration, /AND title='Register, collocation and hedging'/);
  assert.match(migration, /Выбирай сочетания, которые естественно звучат/);
  assert.match(migration, /C1\.12 Register, collocation and calibrated stance/);
  assert.match(migration, /В академическом тексте уместны reject a proposal/);
  assert.match(migration, /formal research report/);
  assert.match(migration, /correct_answer='rejected'/);
  assert.match(migration, /gave the proposal the thumbs-down/);
  assert.match(migration, /WHERE id=63\s+AND lesson_id=/);
  assert.match(migration, /AND prompt='Choose the most natural collocation\.'/);

  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|lesson_sessions|lesson_session_items)/i);
});
