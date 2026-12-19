import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { awardXp } from "../xp.js";
import { prepareLearningAttemptStatements, prepareIrtLiteStatements } from "../learning.js";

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
const DB = {
  prepare(statement) {
    return {
      sql: statement,
      params: [],
      bind(...params) {
        return {
          sql: statement,
          params,
          async first() {
            const rows = await api([sql(statement, params)]);
            return rows[0]?.results?.[0] ?? null;
          }
        };
      }
    };
  },
  async batch(statements) {
    const rows = await api(statements.map(statement => sql(statement.sql, statement.params)));
    return rows.map(row => ({ meta: row.meta }));
  }
};

test("parallel lesson completion creates exactly one XP award and rollback mirror", { skip: !enabled }, async () => {
  const suffix = randomUUID();
  const user = "test-user-" + suffix;
  const session = "test-session-" + suffix;
  await api([
    sql("INSERT INTO users(id,telegram_id) VALUES(?,?)", [user, "tg-" + suffix]),
    sql("INSERT OR IGNORE INTO lessons(id,level,unit_number,title) VALUES(1,'A1',1,'XP integration test')"),
    sql("INSERT INTO lesson_sessions(id,user_id,lesson_id,status) VALUES(?,?,1,'active')", [session, user])
  ]);

  const complete = at => awardXp({ DB }, {
    awardKey: "lesson:" + session,
    userId: user,
    activityType: "lesson_completed",
    xpDelta: 20,
    metadata: { lesson_id: 1, source: "mini_app" },
    source: "mini_app",
    createdAt: at,
    before: [
      DB.prepare("UPDATE lesson_sessions SET status='completed',completed_at=? WHERE id=? AND user_id=? AND status='active'")
        .bind(at, session, user)
    ],
    guardSql: "EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)",
    guardBindings: [session, user, at]
  });

  const results = await Promise.all([
    complete(new Date().toISOString()),
    complete(new Date(Date.now() + 1).toISOString())
  ]);
  assert.equal(results.filter(result => result.awarded).length, 1);
  assert.equal(results.reduce((sum, result) => sum + result.xp_awarded, 0), 20);

  const rows = await api([
    sql("SELECT COUNT(*) AS n,COALESCE(SUM(xp_delta),0) AS xp FROM xp_awards WHERE award_key=?", ["lesson:" + session]),
    sql("SELECT COUNT(*) AS n,COALESCE(SUM(xp_delta),0) AS xp FROM user_activity WHERE json_extract(metadata_json,'$.award_key')=?", ["lesson:" + session])
  ]);
  assert.deepEqual(rows.map(row => row.results[0]), [{ n: 1, xp: 20 }, { n: 1, xp: 20 }]);
});

test("parallel Mini App and Telegram word completion share one award key", { skip: !enabled }, async () => {
  const suffix = randomUUID();
  const user = "test-user-" + suffix;
  const word = Math.floor(Math.random() * 1_000_000_000) + 1;
  await api([
    sql("INSERT INTO users(id,telegram_id) VALUES(?,?)", [user, "tg-" + suffix]),
    sql("INSERT OR IGNORE INTO vocabulary(id,word,translation,level) VALUES(?,?,?,'A1')", [word, "integration-" + suffix, "тест"]),
    sql("INSERT INTO user_word_progress(user_id,vocabulary_id,status) VALUES(?,?,'new')", [user, word])
  ]);

  const learn = (at, source) => awardXp({ DB }, {
    awardKey: "word-learned:" + user + ":" + word,
    userId: user,
    activityType: source === "telegram_voice" ? "pronunciation_passed" : "word_learned",
    xpDelta: 5,
    metadata: { vocabulary_id: word },
    source,
    createdAt: at,
    before: [
      DB.prepare("UPDATE user_word_progress SET status='learned',last_reviewed_at=? WHERE user_id=? AND vocabulary_id=? AND status<>'learned'")
        .bind(at, user, word)
    ],
    guardSql: "EXISTS (SELECT 1 FROM user_word_progress WHERE user_id=? AND vocabulary_id=? AND status='learned' AND last_reviewed_at=?)",
    guardBindings: [user, word, at]
  });

  const results = await Promise.all([
    learn(new Date().toISOString(), "mini_app"),
    learn(new Date(Date.now() + 1).toISOString(), "telegram_voice")
  ]);
  assert.equal(results.filter(result => result.awarded).length, 1);
  assert.equal(results.reduce((sum, result) => sum + result.xp_awarded, 0), 5);

  const rows = await api([
    sql("SELECT COUNT(*) AS n,COALESCE(SUM(xp_delta),0) AS xp,MAX(json_extract(metadata_json,'$.source')) AS source FROM xp_awards WHERE award_key=?", ["word-learned:" + user + ":" + word]),
    sql("SELECT COUNT(*) AS n,COALESCE(SUM(xp_delta),0) AS xp FROM user_activity WHERE json_extract(metadata_json,'$.award_key')=?", ["word-learned:" + user + ":" + word])
  ]);
  assert.deepEqual(rows.map(row => ({ n: row.results[0].n, xp: row.results[0].xp })), [{ n: 1, xp: 5 }, { n: 1, xp: 5 }]);
  assert.ok(["mini_app", "telegram_voice"].includes(rows[0].results[0].source));
});


test("parallel lesson answers claim once and commit learning effects atomically", { skip: !enabled }, async () => {
  const suffix = randomUUID();
  const user = "answer-test-user-" + suffix;
  const session = "answer-test-session-" + suffix;
  const word = Math.floor(Math.random() * 1_000_000_000) + 1;
  const itemId = Math.floor(Math.random() * 1_000_000_000) + 1;

  await api([
    sql("INSERT INTO users(id,telegram_id) VALUES(?,?)", [user, "tg-" + suffix]),
    sql("INSERT OR IGNORE INTO lessons(id,level,unit_number,title) VALUES(1,'A1',1,'Answer integration test')"),
    sql("INSERT OR IGNORE INTO vocabulary(id,word,translation,level) VALUES(?,?,?,'A1')", [word, "answer-" + suffix, "ответ"]),
    sql("INSERT INTO user_word_progress(user_id,vocabulary_id,status) VALUES(?,?,'new')", [user, word]),
    sql("INSERT INTO lesson_sessions(id,user_id,lesson_id,status,total_questions,correct_answers) VALUES(?,?,1,'active',1,0)", [session, user]),
    sql("INSERT INTO lesson_session_items(id,session_id,vocabulary_id,answered,position,expected_answer,exercise_type) VALUES(?,?,?,0,0,?,'translate')", [itemId, session, word, "answer-" + suffix])
  ]);

  const submit = async token => {
    const guard = "EXISTS (SELECT 1 FROM lesson_session_items WHERE id=? AND submission_token=?)";
    const learning = await prepareLearningAttemptStatements(DB, {
      userId: user, skillKey: "word:" + word, isCorrect: true,
      responseMs: 1200, hintUsed: false, claimItemId: itemId, claimToken: token
    });
    const irt = await prepareIrtLiteStatements(DB, {
      userId: user, skillKey: "word:" + word, isCorrect: true,
      claimItemId: itemId, claimToken: token
    });
    const statements = [
      DB.prepare("UPDATE lesson_session_items SET answered=1,is_correct=1,user_answer=?,submission_token=? WHERE id=? AND answered=0 AND EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='active')")
        .bind("answer-" + suffix, token, itemId, session, user),
      DB.prepare("UPDATE lesson_sessions SET correct_answers=correct_answers+1 WHERE id=? AND user_id=? AND status='active' AND " + guard)
        .bind(session, user, itemId, token),
      DB.prepare("INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,last_reviewed_at) SELECT ?,?,'learning',1,1,CURRENT_TIMESTAMP WHERE " + guard + " ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET status='learning',repetitions=user_word_progress.repetitions+1,correct_streak=user_word_progress.correct_streak+1,last_reviewed_at=CURRENT_TIMESTAMP")
        .bind(user, word, itemId, token),
      DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct,response_ms,hint_used) SELECT ?,?,?,1,1200,0 WHERE " + guard)
        .bind(user, String(itemId), "word:" + word, itemId, token),
      ...learning,
      ...irt
    ];
    return DB.batch(statements);
  };

  const [first, second] = await Promise.all([submit(randomUUID()), submit(randomUUID())]);
  const claimChanges = [first[0].meta.changes, second[0].meta.changes];
  assert.deepEqual(claimChanges.sort(), [0, 1]);

  const rows = await api([
    sql("SELECT COUNT(*) AS n FROM user_exercise_events WHERE user_id=? AND exercise_key=?", [user, String(itemId)]),
    sql("SELECT attempts FROM user_skill_memory WHERE user_id=? AND skill_key=?", [user, "word:" + word]),
    sql("SELECT attempts FROM user_skill_state WHERE user_id=? AND skill_key=?", [user, "word:" + word]),
    sql("SELECT repetitions FROM user_word_progress WHERE user_id=? AND vocabulary_id=?", [user, word]),
    sql("SELECT answered FROM lesson_session_items WHERE id=?", [itemId])
  ]);
  assert.equal(rows[0].results[0].n, 1);
  assert.equal(rows[1].results[0].attempts, 1);
  assert.equal(rows[2].results[0].attempts, 1);
  assert.equal(rows[3].results[0].repetitions, 1);
  assert.equal(rows[4].results[0].answered, 1);

  await api([
    sql("DELETE FROM users WHERE id=?", [user]),
    sql("DELETE FROM vocabulary WHERE id=?", [word])
  ]);
});
