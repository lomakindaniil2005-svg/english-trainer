// HLR-inspired scheduling baseline. This is an interpretable heuristic,
// not a trained Half-Life Regression model.
const MIN_HALF_LIFE_HOURS = 0.25;
const MAX_HALF_LIFE_HOURS = 4320;
const TARGET_RECALL = 0.75;
const MIN_RETRY_HOURS = 1 / 6;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function parseSqliteTimestamp(value) {
  if (!value) return NaN;
  const text = String(value);
  return Date.parse(text.includes("T") ? text : text.replace(" ", "T") + "Z");
}

/**
 * Calculate one memory update without database side effects.
 * Recall immediately before the answer controls how much a successful
 * answer may grow the half-life: massed repetitions have diminishing value.
 */
export function calculateMemoryUpdate({
  prior = null,
  nowMs = Date.now(),
  isCorrect,
  responseMs = null,
  hintUsed = false
}) {
  const priorMs = parseSqliteTimestamp(prior?.last_practiced_at);
  const elapsedHours = Number.isFinite(priorMs)
    ? Math.max(0, (nowMs - priorMs) / 3600000)
    : 0;
  const oldHalfLife = clamp(
    Number(prior?.half_life_hours || 24),
    MIN_HALF_LIFE_HOURS,
    MAX_HALF_LIFE_HOURS
  );
  const recallBefore = prior
    ? clamp(Math.pow(2, -elapsedHours / oldHalfLife), 0, 1)
    : 1;

  const latency = Number.isFinite(Number(responseMs)) && Number(responseMs) > 0
    ? clamp(Number(responseMs), 250, 180000)
    : null;

  let nextHalfLife;
  let intervalHours;
  if (isCorrect) {
    const speedFactor = latency === null
      ? 0.72
      : clamp(1.15 - latency / 60000, 0.35, 1.1);
    const quality = (hintUsed ? 0.68 : 1) * speedFactor;

    // At near-perfect recall, a massed repetition earns only 15% of
    // the normal interval-growth reward. At/below target recall it earns full.
    const spacing = prior
      ? clamp((1 - recallBefore) / (1 - TARGET_RECALL), 0.15, 1)
      : 1;
    const growth = 1 + (0.35 + 0.5 * quality) * spacing;
    nextHalfLife = clamp(
      oldHalfLife * growth,
      MIN_HALF_LIFE_HOURS,
      MAX_HALF_LIFE_HOURS
    );
    intervalHours = clamp(
      -Math.log2(TARGET_RECALL) * nextHalfLife,
      0.25,
      720
    );
    if (hintUsed) intervalHours = Math.max(0.25, intervalHours * 0.7);
  } else {
    nextHalfLife = clamp(
      oldHalfLife * 0.35,
      MIN_HALF_LIFE_HOURS,
      MAX_HALF_LIFE_HOURS
    );
    intervalHours = MIN_RETRY_HOURS;
  }

  const estimatedRecall = clamp(
    Math.pow(2, -intervalHours / nextHalfLife),
    0,
    1
  );

  return {
    recallBefore: Number(recallBefore.toFixed(4)),
    nextHalfLife,
    intervalHours,
    estimatedRecall: Number(estimatedRecall.toFixed(4)),
    latency
  };
}

export async function recordLearningAttempt(db, {
  userId, skillKey, isCorrect, responseMs = null, hintUsed = false
}) {
  if (!userId || !skillKey) return null;

  const prior = await db.prepare(
    "SELECT * FROM user_skill_memory WHERE user_id=? AND skill_key=?"
  ).bind(userId, skillKey).first();

  const nowMs = Date.now();
  const update = calculateMemoryUpdate({
    prior,
    nowMs,
    isCorrect,
    responseMs,
    hintUsed
  });
  const { nextHalfLife, intervalHours, estimatedRecall, latency, recallBefore } = update;
  const priorHalfLife = clamp(Number(prior?.half_life_hours || 24), MIN_HALF_LIFE_HOURS, MAX_HALF_LIFE_HOURS);
  const halfLifeFactor = nextHalfLife / priorHalfLife;

  const wordMatch = /^word:(\d+)$/.exec(skillKey);
  if (wordMatch) {
    await db.prepare(
      "UPDATE user_word_progress SET next_review_at=datetime('now','+'||?||' hours') WHERE user_id=? AND vocabulary_id=?"
    ).bind(intervalHours, userId, Number(wordMatch[1])).run();
  }

  await db.prepare(`
    INSERT INTO user_skill_memory
      (user_id,skill_key,half_life_hours,attempts,correct,wrong,last_practiced_at,
       next_review_at,last_response_ms,last_hint_used,estimated_recall,updated_at)
    VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP,datetime('now','+'||?||' hours'),?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(user_id,skill_key) DO UPDATE SET
      half_life_hours=MAX(0.25,MIN(4320,user_skill_memory.half_life_hours*?)),
      attempts=user_skill_memory.attempts+1,
      correct=user_skill_memory.correct+excluded.correct,
      wrong=user_skill_memory.wrong+excluded.wrong,
      last_practiced_at=CURRENT_TIMESTAMP,
      next_review_at=excluded.next_review_at,
      last_response_ms=excluded.last_response_ms,
      last_hint_used=excluded.last_hint_used,
      estimated_recall=excluded.estimated_recall,
      updated_at=CURRENT_TIMESTAMP
  `).bind(
    userId, skillKey, nextHalfLife, 1, isCorrect ? 1 : 0, isCorrect ? 0 : 1,
    intervalHours, latency, hintUsed ? 1 : 0, estimatedRecall, halfLifeFactor
  ).run();

  return {
    recall_before: recallBefore,
    estimated_recall: estimatedRecall,
    half_life_hours: Number(nextHalfLife.toFixed(2)),
    interval_hours: Number(intervalHours.toFixed(2)),
    next_review_at: new Date(nowMs + intervalHours * 3600000).toISOString()
  };
}


/**
 * Build learning-memory writes for inclusion in the same D1 batch as the
 * answer claim. Reads are intentionally performed before the batch; every
 * resulting write is guarded by the unique item submission token.
 */
export async function prepareLearningAttemptStatements(db, {
  userId, skillKey, isCorrect, responseMs = null, hintUsed = false,
  claimItemId, claimToken
}) {
  if (!userId || !skillKey || !claimItemId || !claimToken) return [];
  const prior = await db.prepare(
    "SELECT * FROM user_skill_memory WHERE user_id=? AND skill_key=?"
  ).bind(userId, skillKey).first();
  const nowMs = Date.now();
  const update = calculateMemoryUpdate({ prior, nowMs, isCorrect, responseMs, hintUsed });
  const { nextHalfLife, intervalHours, estimatedRecall, latency } = update;
  // Preserve concurrent interval adjustments: spacing is estimated from the
  // pre-batch read, but the factor is applied to the value present at commit.
  const priorHalfLife = clamp(Number(prior?.half_life_hours || 24), MIN_HALF_LIFE_HOURS, MAX_HALF_LIFE_HOURS);
  const halfLifeFactor = nextHalfLife / priorHalfLife;
  const guard = "EXISTS (SELECT 1 FROM lesson_session_items WHERE id=? AND submission_token=?)";
  const statements = [];
  const wordMatch = /^word:(\d+)$/.exec(skillKey);
  if (wordMatch) {
    statements.push(db.prepare(
      `UPDATE user_word_progress
       SET next_review_at=datetime('now','+'||?||' hours')
       WHERE user_id=? AND vocabulary_id=? AND ${guard}`
    ).bind(intervalHours, userId, Number(wordMatch[1]), claimItemId, claimToken));
  }
  statements.push(db.prepare(`
    INSERT INTO user_skill_memory
      (user_id,skill_key,half_life_hours,attempts,correct,wrong,last_practiced_at,
       next_review_at,last_response_ms,last_hint_used,estimated_recall,updated_at)
    SELECT ?,?,?,1,?,?,CURRENT_TIMESTAMP,datetime('now','+'||?||' hours'),?,?,?,CURRENT_TIMESTAMP
    WHERE ${guard}
    ON CONFLICT(user_id,skill_key) DO UPDATE SET
      half_life_hours=MAX(0.25,MIN(4320,user_skill_memory.half_life_hours*?)),
      attempts=user_skill_memory.attempts+1,
      correct=user_skill_memory.correct+excluded.correct,
      wrong=user_skill_memory.wrong+excluded.wrong,
      last_practiced_at=CURRENT_TIMESTAMP,
      next_review_at=excluded.next_review_at,
      last_response_ms=excluded.last_response_ms,
      last_hint_used=excluded.last_hint_used,
      estimated_recall=excluded.estimated_recall,
      updated_at=CURRENT_TIMESTAMP
  `).bind(
    userId, skillKey, nextHalfLife, isCorrect ? 1 : 0, isCorrect ? 0 : 1,
    intervalHours, latency, hintUsed ? 1 : 0, estimatedRecall, claimItemId, claimToken, halfLifeFactor
  ));
  return statements;
}

// Interpretable Rasch-style IRT-lite baseline. Item difficulty is shared;
// learner ability remains per-user in user_skill_state.
function logistic(value) {
  return 1 / (1 + Math.exp(-value));
}

function logit(probability) {
  const p = Math.max(0.05, Math.min(0.95, probability));
  return Math.log(p / (1 - p));
}

function clampIrt(value, min = -3, max = 3) {
  return Math.max(min, Math.min(max, value));
}

export function rankAdaptiveItems(items, targetProbability = 0.78) {
  return [...items].sort((left, right) => {
    const dueDifference = Number(right.is_due || 0) - Number(left.is_due || 0);
    if (dueDifference) return dueDifference;
    const leftTheta = logit(Number(left.skill_strength ?? 0.5));
    const rightTheta = logit(Number(right.skill_strength ?? 0.5));
    const leftProbability = logistic(leftTheta - Number(left.difficulty || 0));
    const rightProbability = logistic(rightTheta - Number(right.difficulty || 0));
    return Math.abs(leftProbability - targetProbability) - Math.abs(rightProbability - targetProbability);
  });
}


export async function prepareIrtLiteStatements(db, {
  userId, skillKey, isCorrect, claimItemId, claimToken,
  claimSessionId, claimAttemptVersion, claimSessionToken
}) {
  if (!userId || !skillKey) return [];
  const sessionClaim = Boolean(claimSessionId && claimSessionToken && Number.isInteger(Number(claimAttemptVersion)));
  if (!sessionClaim && (!claimItemId || !claimToken)) return [];
  const [learner, item] = await Promise.all([
    db.prepare("SELECT strength FROM user_skill_state WHERE user_id=? AND skill_key=?").bind(userId, skillKey).first(),
    db.prepare("SELECT difficulty FROM skill_difficulty WHERE skill_key=?").bind(skillKey).first()
  ]);
  const theta = logit(Number(learner?.strength ?? 0.5));
  const difficulty = clampIrt(Number(item?.difficulty ?? 0));
  const probability = logistic(theta - difficulty);
  const observed = isCorrect ? 1 : 0;
  const nextTheta = clampIrt(theta + 0.15 * (observed - probability));
  const difficultyDelta = 0.05 * (probability - observed);
  const nextStrength = logistic(nextTheta);
  const strengthDelta = nextStrength - Number(learner?.strength ?? 0.5);
  const guard = sessionClaim ? "EXISTS (SELECT 1 FROM dialogue_sessions WHERE id=? AND attempt_version=? AND last_submission_token=?)" : "EXISTS (SELECT 1 FROM lesson_session_items WHERE id=? AND submission_token=?)";
  const guardBindings = sessionClaim ? [claimSessionId, Number(claimAttemptVersion), claimSessionToken] : [claimItemId, claimToken];
  return [
    db.prepare(`
      INSERT INTO user_skill_state(user_id,skill_key,strength,attempts,correct,updated_at)
      SELECT ?,?,?,1,?,CURRENT_TIMESTAMP WHERE ${guard}
      ON CONFLICT(user_id,skill_key) DO UPDATE SET
        strength=MAX(0.05,MIN(0.99,user_skill_state.strength+?)),
        attempts=user_skill_state.attempts+1,
        correct=user_skill_state.correct+excluded.correct,
        updated_at=CURRENT_TIMESTAMP
    `).bind(userId, skillKey, nextStrength, observed, ...guardBindings, strengthDelta),
    db.prepare(`
      INSERT INTO skill_difficulty(skill_key,difficulty,attempts,correct,updated_at)
      SELECT ?,?,1,?,CURRENT_TIMESTAMP WHERE ${guard}
      ON CONFLICT(skill_key) DO UPDATE SET
        difficulty=MAX(-3,MIN(3,skill_difficulty.difficulty+?)),
        attempts=skill_difficulty.attempts+1,
        correct=skill_difficulty.correct+excluded.correct,
        updated_at=CURRENT_TIMESTAMP
    `).bind(skillKey, difficulty, observed, ...guardBindings, difficultyDelta)
  ];
}

export async function updateIrtLite(db, { userId, skillKey, isCorrect }) {
  if (!userId || !skillKey) return null;
  const [learner, item] = await Promise.all([
    db.prepare("SELECT strength FROM user_skill_state WHERE user_id=? AND skill_key=?").bind(userId, skillKey).first(),
    db.prepare("SELECT difficulty FROM skill_difficulty WHERE skill_key=?").bind(skillKey).first()
  ]);
  const theta = logit(Number(learner?.strength ?? 0.5));
  const difficulty = clampIrt(Number(item?.difficulty ?? 0));
  const probability = logistic(theta - difficulty);
  const observed = isCorrect ? 1 : 0;
  const nextTheta = clampIrt(theta + 0.15 * (observed - probability));
  const difficultyDelta = 0.05 * (probability - observed);
  const nextDifficulty = clampIrt(difficulty + difficultyDelta);
  const nextStrength = logistic(nextTheta);
  const strengthDelta = nextStrength - Number(learner?.strength ?? 0.5);

  await db.batch([
    db.prepare(`
      INSERT INTO user_skill_state(user_id,skill_key,strength,attempts,correct,updated_at)
      VALUES(?,?,?,1,?,CURRENT_TIMESTAMP)
      ON CONFLICT(user_id,skill_key) DO UPDATE SET
        strength=MAX(0.05,MIN(0.99,user_skill_state.strength+?)),
        attempts=user_skill_state.attempts+1,
        correct=user_skill_state.correct+excluded.correct,
        updated_at=CURRENT_TIMESTAMP
    `).bind(userId, skillKey, nextStrength, observed, strengthDelta),
    db.prepare(`
      INSERT INTO skill_difficulty(skill_key,difficulty,attempts,correct,updated_at)
      VALUES(?,?,1,?,CURRENT_TIMESTAMP)
      ON CONFLICT(skill_key) DO UPDATE SET
        difficulty=MAX(-3,MIN(3,skill_difficulty.difficulty+?)),
        attempts=skill_difficulty.attempts+1,
        correct=skill_difficulty.correct+excluded.correct,
        updated_at=CURRENT_TIMESTAMP
    `).bind(skillKey, nextDifficulty, observed, difficultyDelta)
  ]);

  return {
    probability: Number(probability.toFixed(3)),
    ability: Number(nextTheta.toFixed(3)),
    strength: Number(nextStrength.toFixed(3)),
    difficulty: Number(nextDifficulty.toFixed(3))
  };
}
