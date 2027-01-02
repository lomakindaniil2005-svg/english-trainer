import test from "node:test";
import assert from "node:assert/strict";
import { COURSE_LEVELS, normalizeCourseLevel, courseLevelIndex, passesPlacementBand, inferPlacementLevel } from "./curriculum.js";

test("course path covers Pre-A1 through C2 in order", () => {
  assert.deepEqual(COURSE_LEVELS, ["PRE-A1", "A1", "A2", "B1", "B2", "C1", "C2"]);
  assert.deepEqual(COURSE_LEVELS.map(courseLevelIndex), [0, 1, 2, 3, 4, 5, 6]);
});

test("new learners start at Pre-A1 while legacy levels remain compatible", () => {
  assert.equal(normalizeCourseLevel(null), "PRE-A1");
  assert.equal(normalizeCourseLevel("Intermediate"), "B1");
  assert.equal(normalizeCourseLevel("B1-B2"), "B1");
  assert.equal(normalizeCourseLevel("C2"), "C2");
});

function band(vocabularyCorrect, vocabularyTotal = 3, grammarCorrect = 1, grammarTotal = 2) {
  return {
    vocabulary: { correct: vocabularyCorrect, total: vocabularyTotal },
    grammar: { correct: grammarCorrect, total: grammarTotal }
  };
}

test("placement requires vocabulary evidence and uses grammar as a second signal", () => {
  assert.equal(passesPlacementBand(band(2)), true);
  assert.equal(passesPlacementBand(band(1)), false);
  assert.equal(passesPlacementBand(band(3, 3, 0, 2)), false);
  assert.equal(passesPlacementBand({vocabulary:{correct:2,total:3},grammar:{correct:0,total:1}}), true);
  assert.equal(passesPlacementBand({vocabulary:{correct:1,total:1},grammar:{correct:2,total:2}}), false);
});

test("placement cannot jump over a failed CEFR band", () => {
  const score = Object.fromEntries(COURSE_LEVELS.map(level => [level, band(3)]));
  score.A2 = band(1);
  assert.equal(inferPlacementLevel(score), "A2");
});

test("C2 requires passing its own band as well as all earlier bands", () => {
  const score = Object.fromEntries(COURSE_LEVELS.map(level => [level, band(3)]));
  score.C2 = band(1);
  assert.equal(inferPlacementLevel(score), "C1");
  score.C2 = band(3);
  assert.equal(inferPlacementLevel(score), "C2");
});

test("placement rejects coerced score values instead of treating them as numeric evidence", () => {
  assert.equal(passesPlacementBand({
    vocabulary: { correct: true, total: 3 },
    grammar: { correct: 2, total: 2 }
  }), false);
  assert.equal(passesPlacementBand({
    vocabulary: { correct: "3", total: "3" },
    grammar: { correct: 2, total: 2 }
  }), false);
  assert.equal(passesPlacementBand({
    vocabulary: { correct: 3, total: 3 },
    grammar: { correct: false, total: 2 }
  }), false);
  assert.equal(passesPlacementBand({
    vocabulary: { correct: 3, total: 3 },
    grammar: { correct: 2, total: "2" }
  }), false);
});

test("placement rejects explicit null counters while defaulting only omitted counters", () => {
  assert.equal(passesPlacementBand({
    vocabulary: { correct: null, total: 3 },
    grammar: { correct: 2, total: 2 }
  }), false);
  assert.equal(passesPlacementBand({
    vocabulary: { correct: 3, total: null },
    grammar: { correct: 2, total: 2 }
  }), false);
  assert.equal(passesPlacementBand({
    vocabulary: { correct: 3, total: 3 },
    grammar: { correct: null, total: 2 }
  }), false);
  assert.equal(passesPlacementBand({
    vocabulary: { correct: 3, total: 3 },
    grammar: { correct: 2, total: null }
  }), false);
  assert.equal(passesPlacementBand({
    vocabulary: { correct: 3, total: 3 },
    grammar: {}
  }), true);
});
