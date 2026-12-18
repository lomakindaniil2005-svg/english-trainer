import test from "node:test";
import assert from "node:assert/strict";
import { recordLearningAttempt, rankAdaptiveItems } from "./learning.js";

function fakeDb(prior = null) {
  const writes = [];
  return {
    writes,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              return sql.includes("SELECT * FROM user_skill_memory") ? prior : null;
            },
            async run() {
              writes.push({ sql, args });
              return { success: true };
            }
          };
        }
      };
    }
  };
}

test("correct word recall schedules the next review using the memory model", async () => {
  const db = fakeDb();
  const result = await recordLearningAttempt(db, {
    userId: "test-user",
    skillKey: "word:123",
    isCorrect: true,
    responseMs: 800,
    hintUsed: false
  });

  assert.ok(result.interval_hours > 0);
  assert.ok(result.half_life_hours > 24);
  const progressUpdate = db.writes.find(write => write.sql.includes("UPDATE user_word_progress"));
  assert.ok(progressUpdate);
  assert.equal(progressUpdate.args[1], "test-user");
  assert.equal(progressUpdate.args[2], 123);
  assert.ok(Math.abs(progressUpdate.args[0] - result.interval_hours) < 0.02);
});

test("incorrect recall schedules a short retry", async () => {
  const db = fakeDb();
  const result = await recordLearningAttempt(db, {
    userId: "test-user",
    skillKey: "word:456",
    isCorrect: false,
    responseMs: 1800,
    hintUsed: false
  });

  assert.ok(Math.abs(result.interval_hours - 1 / 6) < 0.01);
  const progressUpdate = db.writes.find(write => write.sql.includes("UPDATE user_word_progress"));
  assert.ok(progressUpdate);
  assert.ok(Math.abs(progressUpdate.args[0] - 1 / 6) < 1e-9);
});

test("grammar memory updates do not alter vocabulary scheduling", async () => {
  const db = fakeDb();
  await recordLearningAttempt(db, {
    userId: "test-user",
    skillKey: "grammar:12",
    isCorrect: true
  });

  assert.equal(db.writes.some(write => write.sql.includes("UPDATE user_word_progress")), false);
});

test("adaptive ranking prioritizes due items and targets useful difficulty", () => {
  const ranked = rankAdaptiveItems([
    { id: "easy", is_due: 0, skill_strength: 0.99, difficulty: -2 },
    { id: "due", is_due: 1, skill_strength: 0.5, difficulty: 0 },
    { id: "target", is_due: 0, skill_strength: 0.7, difficulty: 0 }
  ]);

  assert.equal(ranked[0].id, "due");
  assert.ok(ranked.some(item => item.id === "target"));
});
