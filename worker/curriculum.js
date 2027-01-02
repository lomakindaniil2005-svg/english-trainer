export const COURSE_LEVELS = ["PRE-A1", "A1", "A2", "B1", "B2", "C1", "C2"];

export function normalizeCourseLevel(level) {
  if (level === "Intermediate" || level === "B1-B2") return "B1";
  return COURSE_LEVELS.includes(level) ? level : "PRE-A1";
}

export function courseLevelIndex(level) {
  return COURSE_LEVELS.indexOf(normalizeCourseLevel(level));
}

/**
 * A placement band needs evidence from vocabulary. Grammar is a second signal
 * when at least two grammar items exist; one isolated item is advisory only.
 */
function validScoreCounts(correct, total) {
  return typeof total === "number" &&
    typeof correct === "number" &&
    Number.isSafeInteger(total) &&
    Number.isSafeInteger(correct) &&
    total >= 0 &&
    correct >= 0 &&
    correct <= total;
}

export function passesPlacementBand(result) {
  const vocabulary = result?.vocabulary || {};
  const grammar = result?.grammar || {};
  const vocabularyTotal = vocabulary.total === undefined ? 0 : vocabulary.total;
  const vocabularyCorrect = vocabulary.correct === undefined ? 0 : vocabulary.correct;
  const grammarTotal = grammar.total === undefined ? 0 : grammar.total;
  const grammarCorrect = grammar.correct === undefined ? 0 : grammar.correct;

  // Invalid or incomplete evidence must never promote a learner to a higher band.
  if (!validScoreCounts(vocabularyCorrect, vocabularyTotal)) return false;
  if (!validScoreCounts(grammarCorrect, grammarTotal)) return false;
  if (vocabularyTotal < 2) return false;
  if (vocabularyCorrect / vocabularyTotal < 2 / 3) return false;
  if (grammarTotal >= 2 && grammarCorrect / grammarTotal < 0.5) return false;
  return true;
}

/** Infer the highest consecutive band passed; never jump over a weak band. */
export function inferPlacementLevel(score) {
  let level = COURSE_LEVELS[0];
  for (let index = 0; index < COURSE_LEVELS.length - 1; index += 1) {
    if (!passesPlacementBand(score?.[COURSE_LEVELS[index]])) return level;
    level = COURSE_LEVELS[index + 1];
  }
  return passesPlacementBand(score?.C2) ? "C2" : "C1";
}
