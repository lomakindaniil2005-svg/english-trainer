import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_cefr_dialogue_hint_quality.sql", import.meta.url),
  "utf8"
);

test("A1-C1 dialogue hints guide the response strategy rather than giving model wording", () => {
  const updates = migration.match(/UPDATE dialogue_turns SET hint=/g) || [];
  assert.equal(updates.length, 20);
  assert.match(migration, /'a1_first_meeting' AND turn_number=1/);
  assert.match(migration, /'a2_hotel_checkin' AND turn_number=4/);
  assert.match(migration, /'b1_late_delivery' AND turn_number=2/);
  assert.match(migration, /'b2_project_negotiation' AND turn_number=3/);
  assert.match(migration, /'c1_policy_debate' AND turn_number=4/);
  assert.doesNotMatch(
    migration,
    /I''m from|I''d like to|Could you|provided that|as long as|subject to|I would challenge|On balance|Nice to meet you/i
  );
  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|dialogue_sessions)/i);
});
