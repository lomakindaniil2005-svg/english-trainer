import test from "node:test";
import assert from "node:assert/strict";
import { buildLessonAnswerResponse } from "../session.js";

test("incorrect vocabulary answer does not disclose expected answer, translation, or example", () => {
  const response = buildLessonAnswerResponse({
    correct: false,
    expected: "appointment",
    translation: "встреча по договорённости",
    example: "I have an appointment at noon.",
    hearts: 4
  });

  assert.equal(response.correct, false);
  assert.equal(response.hearts, 4);
  assert.equal(typeof response.feedback, "string");
  assert.equal("expected" in response, false);
  assert.equal("translation" in response, false);
  assert.equal("example" in response, false);
  assert.doesNotMatch(JSON.stringify(response), /appointment|встреча по договорённости|I have an appointment/i);
});

test("incorrect grammar answer does not disclose expected answer or explanation", () => {
  const response = buildLessonAnswerResponse({
    correct: false,
    expected: "had reviewed",
    translation: "Past Perfect",
    example: "They had reviewed the file before the audit.",
    hearts: 3,
    isGrammar: true
  });

  assert.equal(response.correct, false);
  assert.equal("expected" in response, false);
  assert.equal("translation" in response, false);
  assert.equal("example" in response, false);
  assert.doesNotMatch(JSON.stringify(response), /had reviewed|Past Perfect|They had reviewed/i);
  assert.match(response.feedback, /попробуй ещё раз/i);
});

test("correct answer may include the answer and its learning context", () => {
  const response = buildLessonAnswerResponse({
    correct: true,
    expected: "appointment",
    translation: "встреча по договорённости",
    example: "I have an appointment at noon.",
    hearts: 5
  });

  assert.equal(response.correct, true);
  assert.equal(response.expected, "appointment");
  assert.equal(response.translation, "встреча по договорённости");
  assert.equal(response.example, "I have an appointment at noon.");
});
