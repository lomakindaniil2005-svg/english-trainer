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
export function passesPlacementBand(result) {
  const vocabulary = result?.vocabulary || {};
  const grammar = result?.grammar || {};
  const vocabularyTotal = Number(vocabulary.total || 0);
  const grammarTotal = Number(grammar.total || 0);
  if (vocabularyTotal < 2) return false;
  if (Number(vocabulary.correct || 0) / vocabularyTotal < 2 / 3) return false;
  if (grammarTotal >= 2 && Number(grammar.correct || 0) / grammarTotal < 0.5) return false;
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
