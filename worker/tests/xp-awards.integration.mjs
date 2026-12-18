import assert from "node:assert/strict";
import { test } from "node:test";

// Cloudflare D1 integration test. Run only against a disposable test database:
// CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... D1_DATABASE_ID=... node worker/tests/xp-awards.integration.mjs
const token = process.env.CLOUDFLARE_API_TOKEN;
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
const database = process.env.D1_DATABASE_ID;
const enabled = Boolean(token && account && database);
const api = async batch => {
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}/query`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({ batch })
  });
  const payload = await response.json();
  assert.equal(response.ok, true, JSON.stringify(payload.errors || payload));
  assert.equal(payload.success, true, JSON.stringify(payload.errors));
  return payload.result;
};
const sql = (statement, params = []) => ({ sql: statement, params });

test("parallel lesson completion creates exactly one XP award and rollback mirror", { skip: !enabled }, async () => {
  const suffix = crypto.randomUUID();
  const user = "test-user-" + suffix;
  const session = "test-session-" + suffix;
  await api([
    sql("INSERT INTO users(id,telegram_id) VALUES(?,?)", [user, "tg-" + suffix]),
    sql("INSERT INTO lesson_sessions(id,user_id,lesson_id,status) VALUES(?,?,1,'active')", [session, user])
  ]);
  const complete = at => api([
    sql("UPDATE lesson_sessions SET status='completed',completed_at=? WHERE id=? AND user_id=? AND status='active'", [at, session, user]),
    sql(`INSERT OR IGNORE INTO xp_awards(award_key,user_id,activity_type,xp_delta,metadata_json,created_at)
      SELECT ?,?,'lesson_completed',20,?,? WHERE EXISTS(
        SELECT 1 FROM lesson_sessions WHERE id=? AND status='completed' AND completed_at=?
      )`, ["lesson:" + session, user, JSON.stringify({ source: "mini_app", award_key: "lesson:" + session }), at, session, at]),
    sql(`INSERT INTO user_activity(user_id,activity_type,xp_delta,metadata_json,created_at)
      SELECT a.user_id,a.activity_type,a.xp_delta,a.metadata_json,a.created_at FROM xp_awards a
      WHERE a.award_key=? AND a.created_at=? AND NOT EXISTS(
        SELECT 1 FROM user_activity ua WHERE json_extract(ua.metadata_json,'$.award_key')=a.award_key
      )`, ["lesson:" + session, at])
  ]);
  await Promise.all([complete(new Date().toISOString()), complete(new Date(Date.now()+1).toISOString())]);
  const rows = await api([
    sql("SELECT COUNT(*) AS n,COALESCE(SUM(xp_delta),0) AS xp FROM xp_awards WHERE award_key=?", ["lesson:" + session]),
    sql("SELECT COUNT(*) AS n,COALESCE(SUM(xp_delta),0) AS xp FROM user_activity WHERE json_extract(metadata_json,'$.award_key')=?", ["lesson:" + session])
  ]);
  assert.deepEqual(rows.map(x => x.results[0]), [{ n: 1, xp: 20 }, { n: 1, xp: 20 }]);
});

test("parallel Mini App and Telegram word completion share one award key", { skip: !enabled }, async () => {
  const suffix = crypto.randomUUID();
  const user = "test-user-" + suffix;
  const word = Math.floor(Math.random() * 1_000_000_000) + 1;
  await api([
    sql("INSERT INTO users(id,telegram_id) VALUES(?,?)", [user, "tg-" + suffix]),
    sql("INSERT INTO user_word_progress(user_id,vocabulary_id,status) VALUES(?,?,'new')", [user, word])
  ]);
  const learn = (at, source) => api([
    sql("UPDATE user_word_progress SET status='learned',last_reviewed_at=? WHERE user_id=? AND vocabulary_id=? AND status<>'learned'", [at, user, word]),
    sql(`INSERT OR IGNORE INTO xp_awards(award_key,user_id,activity_type,xp_delta,metadata_json,created_at)
      SELECT ?,?,'word_learned',5,?,? WHERE EXISTS(
        SELECT 1 FROM user_word_progress WHERE user_id=? AND vocabulary_id=? AND status='learned' AND last_reviewed_at=?
      )`, ["word-learned:" + user + ":" + word, user, JSON.stringify({ source, award_key: "word-learned:" + user + ":" + word }), at, user, word, at]),
    sql(`INSERT INTO user_activity(user_id,activity_type,xp_delta,metadata_json,created_at)
      SELECT a.user_id,a.activity_type,a.xp_delta,a.metadata_json,a.created_at FROM xp_awards a
      WHERE a.award_key=? AND a.created_at=? AND NOT EXISTS(
        SELECT 1 FROM user_activity ua WHERE json_extract(ua.metadata_json,'$.award_key')=a.award_key
      )`, ["word-learned:" + user + ":" + word, at])
  ]);
  await Promise.all([
    learn(new Date().toISOString(), "mini_app"),
    learn(new Date(Date.now()+1).toISOString(), "telegram_voice")
  ]);
  const rows = await api([
    sql("SELECT COUNT(*) AS n,COALESCE(SUM(xp_delta),0) AS xp,MAX(json_extract(metadata_json,'$.source')) AS source FROM xp_awards WHERE award_key=?", ["word-learned:" + user + ":" + word]),
    sql("SELECT COUNT(*) AS n,COALESCE(SUM(xp_delta),0) AS xp FROM user_activity WHERE json_extract(metadata_json,'$.award_key')=?", ["word-learned:" + user + ":" + word])
  ]);
  assert.deepEqual(rows.map(x => ({ n:x.results[0].n, xp:x.results[0].xp })), [{ n: 1, xp: 5 }, { n: 1, xp: 5 }]);
  assert.ok(["mini_app", "telegram_voice"].includes(rows[0].results[0].source));
});
