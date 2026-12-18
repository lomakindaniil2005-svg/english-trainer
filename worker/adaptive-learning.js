import { createEmptyCard, FSRS, generatorParameters, Rating, State } from "ts-fsrs";

export const fsrsModelVersion = "ts-fsrs@5.2.3/FSRS-6";

const scheduler = new FSRS(generatorParameters({
  request_retention: 0.9,
  maximum_interval: 365,
  enable_fuzz: false,
  enable_short_term: true,
  learning_steps: ["1m", "10m"],
  relearning_steps: ["10m"]
}));

const parseSqliteUtc = value => {
  if (!value) return null;
  const text = String(value).trim();
  const iso = text.includes("T") ? text : text.replace(" ", "T") + "Z";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

export function serializeFsrsCard(card) {
  return JSON.stringify({
    ...card,
    due: card.due.toISOString(),
    last_review: card.last_review ? card.last_review.toISOString() : null
  });
}

export function deserializeFsrsCard(value) {
  if (!value) return null;
  try {
    const saved = JSON.parse(value);
    const due = parseSqliteUtc(saved.due);
    const lastReview = parseSqliteUtc(saved.last_review);
    if (!due || !Number.isFinite(Number(saved.stability)) || !Number.isFinite(Number(saved.difficulty))) return null;
    return {
      ...saved,
      due,
      last_review: lastReview || undefined,
      state: Number(saved.state)
    };
  } catch {
    return null;
  }
}

function restoreLegacyCard(progress, now) {
  const saved = deserializeFsrsCard(progress?.fsrs_state_json);
  if (saved) return saved;

  const lastReview = parseSqliteUtc(progress?.last_reviewed_at);
  const oldDue = parseSqliteUtc(progress?.next_review_at);
  const card = createEmptyCard(lastReview || now);

  // Legacy progress has counts and due dates but no review-grade history.
  // Seed a conservative FSRS state from the last known interval without
  // fabricating past review events or changing the learner's current due date.
  const repetitions = Math.max(0, Number(progress?.repetitions) || 0);
  if (lastReview && repetitions > 0) {
    const intervalDays = oldDue
      ? Math.max(0.1, (oldDue.getTime() - lastReview.getTime()) / 86400000)
      : Math.max(1, Math.min(14, repetitions));
    card.state = State.Review;
    card.reps = repetitions;
    card.stability = Math.max(0.1, intervalDays);
    card.difficulty = 5;
    card.scheduled_days = intervalDays;
    card.last_review = lastReview;
    card.due = oldDue || now;
  }
  return card;
}

export function createInitialFsrsCard(now = new Date()) {
  const card = createEmptyCard(now);
  card.due = new Date(now.getTime() + 10 * 60 * 1000);
  return serializeFsrsCard(card);
}

export function scheduleFsrsReview(progress, correct, now = new Date(), hintUsed = false) {
  const card = restoreLegacyCard(progress, now);
  // A correct answer after a hint is deliberately graded Hard. We do not infer
  // Easy from response speed or a multiple-choice tap.
  const rating = correct ? (hintUsed ? Rating.Hard : Rating.Good) : Rating.Again;
  const result = scheduler.next(card, now, rating);
  return {
    card: result.card,
    nextReviewAt: result.card.due,
    rating,
    state: result.card.state,
    schedulerVersion: fsrsModelVersion,
    serialized: serializeFsrsCard(result.card)
  };
}

const EXERCISE_DIFFICULTY = Object.freeze({
  recognize: -1.0,
  word_bank: -0.25,
  translate: 0.1,
  cloze: 0.35,
  listen: 0.55
});

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sigmoid = value => 1 / (1 + Math.exp(-clamp(value, -12, 12)));
const logit = probability => Math.log(probability / (1 - probability));

export function predictExerciseSuccess(strength, exerciseType) {
  const p = clamp(Number.isFinite(Number(strength)) ? Number(strength) : 0.5, 0.05, 0.95);
  const ability = logit(p);
  const difficulty = EXERCISE_DIFFICULTY[exerciseType] ?? 0;
  return sigmoid(ability - difficulty);
}

export function chooseAdaptiveExercise(strength, allowedTypes, position = 0, targetSuccess = 0.75) {
  const types = Array.isArray(allowedTypes) && allowedTypes.length ? allowedTypes : ["recognize", "translate"];
  const preferred = types[position % types.length];
  const scored = types.map((type, index) => ({
    type,
    probability: predictExerciseSuccess(strength, type),
    rotationPenalty: type === preferred ? 0 : 0.015 * ((index + types.length - (position % types.length)) % types.length)
  }));
  scored.sort((a, b) =>
    (Math.abs(a.probability - targetSuccess) + a.rotationPenalty) -
    (Math.abs(b.probability - targetSuccess) + b.rotationPenalty)
  );
  return { type: scored[0].type, predictedSuccess: scored[0].probability };
}
