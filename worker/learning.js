const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function estimateHalfLifeHours({ repetitions = 0, correctStreak = 0, errorRate = 0, strength = 0.2 } = {}) {
  const log2Hours = 3.2
    + 0.55 * Math.sqrt(Math.max(0, repetitions))
    + 0.25 * Math.min(8, Math.max(0, correctStreak))
    + 0.7 * clamp(Number(strength) || 0, 0.05, 0.99)
    - 0.8 * clamp(Number(errorRate) || 0, 0, 1);
  return clamp(2 ** log2Hours, 1, 6480);
}

export function recallProbability(elapsedHours, halfLifeHours) {
  if (!(halfLifeHours > 0)) return 0;
  return clamp(2 ** (-Math.max(0, Number(elapsedHours) || 0) / halfLifeHours), 0, 1);
}

export function nextReviewDelayMinutes(features = {}) {
  const halfLife = estimateHalfLifeHours(features);
  // Schedule at approximately 75% predicted recall: 2^(-delta / h) = 0.75.
  return Math.round(clamp(halfLife * 0.415 * 60, 10, 6480 * 60));
}

export function chooseExerciseTypes(strength = 0.2, mode = "core") {
  if (mode === "legendary") return ["translate", "cloze", "listen"];
  if (strength < 0.4) return ["recognize", "word_bank", "recognize", "translate"];
  if (strength < 0.72) return ["word_bank", "translate", "cloze", "listen"];
  return ["translate", "cloze", "listen", "word_bank"];
}
