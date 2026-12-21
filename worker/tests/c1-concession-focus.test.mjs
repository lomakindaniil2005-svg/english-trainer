import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261221_c1_concession_focus.sql", import.meta.url),
  "utf8"
);

test("C1.11 focuses on concession and qualification rather than repeating result linkers", () => {
  assert.equal((migration.match(/UPDATE grammar_topics/g) || []).length, 1);
  assert.equal((migration.match(/UPDATE lesson_theory/g) || []).length, 1);
  assert.equal((migration.match(/UPDATE lesson_grammar_questions/g) || []).length, 1);

  assert.match(migration, /topic_key='c1_advanced_linking_concession'/);
  assert.match(migration, /Advanced linking: concession and consequence/);
  assert.match(migration, /C1\.11 Cohesion, concession and logical precision/);
  assert.match(migration, /Notwithstanding \+ noun phrase/);
  assert.match(migration, /Albeit \+ adjective/);
  assert.match(migration, /Insofar as/);
  assert.match(migration, /___ the substantial cost, the board approved the project/);
  assert.match(migration, /options_json='\["Notwithstanding","Thereby","Whereby"\]'/);
  assert.match(migration, /correct_answer='Notwithstanding'/);
  assert.match(migration, /WHERE id=62\s+AND lesson_id=/);
  assert.match(migration, /prompt='Choose the correct linker: The system was redesigned, ___ improving reliability\.'/);

  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|lesson_sessions|lesson_session_items)/i);
});
