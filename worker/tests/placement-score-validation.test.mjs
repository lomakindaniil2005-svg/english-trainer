import test from "node:test";
import assert from "node:assert/strict";
import { passesPlacementBand } from "../curriculum.js";

test("placement rejects malformed score counts instead of promoting a learner", () => {
  const validVocabulary = { correct: 2, total: 3 };
  for (const invalid of [
    { correct: 4, total: 3 },
    { correct: -1, total: 3 },
    { correct: 1.5, total: 3 },
    { correct: 2, total: -3 },
    { correct: 2, total: Number.NaN },
    { correct: Number.POSITIVE_INFINITY, total: 3 }
  ]) {
    assert.equal(passesPlacementBand({ vocabulary: invalid, grammar: { correct: 2, total: 2 } }), false);
  }
  assert.equal(passesPlacementBand({ vocabulary: validVocabulary, grammar: { correct: 3, total: 2 } }), false);
  assert.equal(passesPlacementBand({ vocabulary: validVocabulary, grammar: { correct: -1, total: 2 } }), false);
  assert.equal(passesPlacementBand({ vocabulary: validVocabulary, grammar: { correct: 1, total: 1 } }), true);
});
