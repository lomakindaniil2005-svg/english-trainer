export async function awardXp(env, {
  awardKey,
  userId,
  activityType,
  xpDelta,
  metadata = {},
  source,
  before = [],
  createdAt: requestedCreatedAt,
  guardSql = "1 = 1",
  guardBindings = []
}) {
  const amount = Math.trunc(Number(xpDelta));
  if (!awardKey || !userId || !activityType ||
      !Number.isInteger(amount) || amount <= 0) {
    throw new Error("Invalid XP award");
  }

  const createdAt = requestedCreatedAt || new Date().toISOString();
  const details = {
    ...metadata,
    ...(source ? { source } : {}),
    award_key: awardKey
  };
  const metadataJson = JSON.stringify(details);

  const insertAward = env.DB.prepare(`
    INSERT OR IGNORE INTO xp_awards
      (award_key, user_id, activity_type, xp_delta, metadata_json, created_at)
    SELECT ?, ?, ?, ?, ?, ?
    WHERE ${guardSql}
  `).bind(
    awardKey, userId, activityType, amount, metadataJson, createdAt,
    ...guardBindings
  );

  const mirrorActivity = env.DB.prepare(`
    INSERT INTO user_activity
      (user_id, activity_type, xp_delta, metadata_json, created_at)
    SELECT a.user_id, a.activity_type, a.xp_delta, a.metadata_json, a.created_at
    FROM xp_awards a
    WHERE a.award_key = ?
      AND a.created_at = ?
      AND NOT EXISTS (
        SELECT 1 FROM user_activity ua
        WHERE json_extract(ua.metadata_json, '$.award_key') = a.award_key
      )
  `).bind(awardKey, createdAt);

  // The guard mutation, ledger insert and legacy mirror are one atomic D1 batch.
  const results = await env.DB.batch([...before, insertAward, mirrorActivity]);
  const ledgerResult = results[before.length];
  const inserted = Number(ledgerResult?.meta?.changes ?? 0) === 1;

  return {
    awarded: inserted,
    xp_awarded: inserted ? amount : 0
  };
}
