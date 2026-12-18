import test from "node:test";
import assert from "node:assert/strict";
import {
  chooseAdaptiveExercise,
  createInitialFsrsCard,
  fsrsModelVersion,
  scheduleFsrsReview
} from "./adaptive-learning.js";

test("new vocabulary receives a persisted FSRS card and short first interval", () => {
  const now = new Date("2026-12-18T10:00:00.000Z");
  const state = JSON.parse(createInitialFsrsCard(now));
  assert.equal(state.state, 0);
  assert.equal(state.due, "2026-12-18T10:10:00.000Z");
  assert.equal(fsrsModelVersion, "ts-fsrs@5.2.3/FSRS-6");
});

test("successful recall schedules and persists a valid FSRS state", () => {
  const now = new Date("2026-12-18T10:10:00.000Z");
  const initial = { fsrs_state_json: createInitialFsrsCard(new Date("2026-12-18T10:00:00.000Z")), repetitions: 0 };
  const result = scheduleFsrsReview(initial, true, now);
  assert.ok(result.nextReviewAt instanceof Date);
  assert.ok(result.nextReviewAt.getTime() > now.getTime());
  const saved = JSON.parse(result.serialized);
  assert.equal(saved.due, result.nextReviewAt.toISOString());
  assert.equal(saved.reps, 1);
});

test("incorrect recall is scheduled as Again and does not lose card state", () => {
  const now = new Date("2026-12-18T10:20:00.000Z");
  const initial = { fsrs_state_json: createInitialFsrsCard(new Date("2026-12-18T10:00:00.000Z")), repetitions: 0 };
  const result = scheduleFsrsReview(initial, false, now);
  assert.equal(result.rating, 1);
  assert.ok(result.nextReviewAt.getTime() > now.getTime());
  assert.equal(JSON.parse(result.serialized).lapses, 1);
});

test("hinted correct recall is graded Hard rather than Easy", () => {
  const now = new Date("2026-12-18T10:20:00.000Z");
  const result = scheduleFsrsReview({ fsrs_state_json: createInitialFsrsCard(now) }, true, now, true);
  assert.equal(result.rating, 2);
});

test("adaptive exercise selection only returns an allowed exercise", () => {
  const allowed = ["recognize", "word_bank", "translate", "cloze", "listen"];
  for (const strength of [0.2, 0.5, 0.8, 0.95]) {
    const selected = chooseAdaptiveExercise(strength, allowed, 2);
    assert.ok(allowed.includes(selected.type));
    assert.ok(selected.predictedSuccess > 0 && selected.predictedSuccess < 1);
  }
});
