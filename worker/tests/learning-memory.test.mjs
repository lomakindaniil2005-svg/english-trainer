import test from "node:test";
import assert from "node:assert/strict";
import { recordLearningAttempt } from "../learning.js";

function fakeDb(prior = null) {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      return {
        bind(...values) {
          return {
            first: async () => prior,
            run: async () => { calls.push({ sql, values }); return { success: true }; }
          };
        }
      };
    }
  };
}

test("first correct recall schedules a later review and persists the skill", async () => {
  const db = fakeDb();
  const result = await recordLearningAttempt(db, {
    userId: "test-user", skillKey: "word:42", isCorrect: true,
    responseMs: 1800, hintUsed: false
  });
  assert.ok(result.half_life_hours > 24);
  assert.ok(result.interval_hours > 0);
  assert.equal(db.calls.length, 2);
  assert.match(db.calls[1].sql, /INSERT INTO user_skill_memory/);
  assert.match(db.calls[0].sql, /UPDATE user_word_progress/);
  assert.match(db.calls[1].sql, /ON CONFLICT/);
  assert.equal(db.calls[1].values[0], "test-user");
  assert.equal(db.calls[1].values[1], "word:42");
});

test("an incorrect answer sharply shortens the interval", async () => {
  const db = fakeDb({
    half_life_hours: 48,
    last_practiced_at: new Date().toISOString().replace("T", " ").slice(0, 19)
  });
  const result = await recordLearningAttempt(db, {
    userId: "test-user", skillKey: "grammar:7", isCorrect: false,
    responseMs: 12000, hintUsed: false
  });
  assert.equal(result.half_life_hours, 16.8);
  assert.ok(result.interval_hours <= 0.171);
  assert.equal(db.calls[0].values[1], "grammar:7");
});
