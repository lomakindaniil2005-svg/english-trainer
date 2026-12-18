import test from "node:test";
import assert from "node:assert/strict";
import { COURSE_LEVELS, normalizeCourseLevel, courseLevelIndex } from "./curriculum.js";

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
