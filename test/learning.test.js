import test from "node:test";
import assert from "node:assert/strict";
import { estimateHalfLifeHours, recallProbability, nextReviewDelayMinutes, chooseExerciseTypes } from "../worker/learning.js";

test("half-life grows with successful repetitions and stable recall", () => {
  const fresh = estimateHalfLifeHours({ repetitions: 0, correctStreak: 0, strength: 0.2 });
  const practiced = estimateHalfLifeHours({ repetitions: 8, correctStreak: 5, strength: 0.9 });
  assert.ok(practiced > fresh);
});

test("errors shorten the estimated half-life", () => {
  const clean = estimateHalfLifeHours({ repetitions: 3, correctStreak: 2, errorRate: 0 });
  const difficult = estimateHalfLifeHours({ repetitions: 3, correctStreak: 0, errorRate: 0.8 });
  assert.ok(difficult < clean);
});

test("forgetting curve predicts 50 percent recall at one half-life", () => {
  assert.equal(recallProbability(24, 24), 0.5);
  assert.equal(recallProbability(0, 24), 1);
});

test("review delay targets roughly 75 percent recall and remains bounded", () => {
  const minutes = nextReviewDelayMinutes({ repetitions: 1, correctStreak: 1, strength: 0.4 });
  assert.ok(minutes >= 10 && minutes <= 6480 * 60);
});

test("exercise production rises with mastery", () => {
  assert.ok(chooseExerciseTypes(0.9).includes("listen"));
  assert.ok(chooseExerciseTypes(0.1).includes("recognize"));
  assert.deepEqual(chooseExerciseTypes(0.9, "legendary"), ["translate", "cloze", "listen"]);
});
