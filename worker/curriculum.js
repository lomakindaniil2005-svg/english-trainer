export const COURSE_LEVELS = ["PRE-A1", "A1", "A2", "B1", "B2", "C1", "C2"];

export function normalizeCourseLevel(level) {
  if (level === "Intermediate" || level === "B1-B2") return "B1";
  return COURSE_LEVELS.includes(level) ? level : "PRE-A1";
}

export function courseLevelIndex(level) {
  return COURSE_LEVELS.indexOf(normalizeCourseLevel(level));
}
