import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261221_dialogue_hints_no_answer_leak.sql", import.meta.url),
  "utf8"
);

test("all active Pre-A1–C1 dialogue hints give strategy without English answer wording", () => {
  const updates = [...migration.matchAll(
    /UPDATE dialogue_turns SET hint='([^']+)'\s+WHERE scenario_key='([^']+)' AND turn_number=(\d+);/g
  )];

  assert.equal(updates.length, 24);
  const keys = updates.map(([, , scenario, turn]) => `${scenario}:${turn}`);
  assert.equal(new Set(keys).size, 24);

  for (const [, hint] of updates) {
    assert.ok(hint.length >= 25, "hint should contain useful strategic guidance");
    assert.doesNotMatch(hint, /[A-Za-z]/, `hint contains answer-shaped English wording: ${hint}`);
  }

  for (const scenario of [
    "pre_a1_basic_contact", "a1_first_meeting", "a2_hotel_checkin",
    "b1_late_delivery", "b2_project_negotiation", "c1_policy_debate"
  ]) {
    assert.equal(keys.filter(key => key.startsWith(`${scenario}:`)).length, 4);
  }

  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|dialogue_sessions|dialogue_attempts)/i);
});
