import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateMemoryUpdate,
  recordLearningAttempt,
  rankAdaptiveItems
} from "./learning.js";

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

test("first correct recall schedules a useful interval and persists projected recall", async () => {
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
  assert.ok(result.estimated_recall > 0 && result.estimated_recall < 1);
  const progressUpdate = db.writes.find(write => write.sql.includes("UPDATE user_word_progress"));
  assert.ok(progressUpdate);
  assert.equal(progressUpdate.args[1], "test-user");
  assert.equal(progressUpdate.args[2], 123);
  assert.ok(Math.abs(progressUpdate.args[0] - result.interval_hours) < 0.02);
  const memoryWrite = db.writes.find(write => write.sql.includes("INSERT INTO user_skill_memory"));
  assert.equal(memoryWrite.args[9], result.estimated_recall);
});

test("incorrect recall schedules a short retry and lowers half-life", () => {
  const nowMs = Date.now();
  const prior = {
    half_life_hours: 24,
    last_practiced_at: new Date(nowMs - 12 * 3600000).toISOString()
  };
  const result = calculateMemoryUpdate({
    prior, nowMs, isCorrect: false, responseMs: 1800, hintUsed: false
  });
  assert.equal(result.intervalHours, 1 / 6);
  assert.ok(Math.abs(result.nextHalfLife - 8.4) < 1e-9);
  assert.ok(result.estimatedRecall < 1);
});

test("massed correct repetition produces only modest half-life growth", () => {
  const nowMs = Date.now();
  const prior = {
    half_life_hours: 24,
    last_practiced_at: new Date(nowMs - 60 * 1000).toISOString()
  };
  const result = calculateMemoryUpdate({
    prior, nowMs, isCorrect: true, responseMs: 800, hintUsed: false
  });
  assert.ok(result.recallBefore > 0.99);
  assert.ok(result.nextHalfLife < 30);
  assert.ok(result.nextHalfLife / 24 < 1.25);
});

test("recall near target earns stronger interval growth than a massed repetition", () => {
  const nowMs = Date.now();
  const prior = {
    half_life_hours: 24,
    last_practiced_at: new Date(nowMs - 24 * 0.4150375 * 3600000).toISOString()
  };
  const due = calculateMemoryUpdate({
    prior, nowMs, isCorrect: true, responseMs: 800, hintUsed: false
  });
  const massed = calculateMemoryUpdate({
    prior: { ...prior, last_practiced_at: new Date(nowMs - 60 * 1000).toISOString() },
    nowMs, isCorrect: true, responseMs: 800, hintUsed: false
  });
  assert.ok(Math.abs(due.recallBefore - 0.75) < 0.01);
  assert.ok(due.nextHalfLife > massed.nextHalfLife);
});

test("five rapid correct repetitions cannot multiply half-life excessively", () => {
  const nowMs = Date.now();
  let prior = null;
  for (let i = 0; i < 5; i++) {
    const update = calculateMemoryUpdate({
      prior,
      nowMs: nowMs + i * 60 * 1000,
      isCorrect: true,
      responseMs: 800,
      hintUsed: false
    });
    prior = {
      half_life_hours: update.nextHalfLife,
      last_practiced_at: new Date(nowMs + i * 60 * 1000).toISOString()
    };
  }
  assert.ok(prior.half_life_hours / 24 < 4);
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
