import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  calculateMemoryUpdate,
  prepareLearningAttemptStatements,
  prepareIrtLiteStatements
} from "./learning.js";

function makeD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    CREATE TABLE lesson_session_items(
      id INTEGER PRIMARY KEY,
      answered INTEGER NOT NULL DEFAULT 0,
      is_correct INTEGER,
      user_answer TEXT,
      submission_token TEXT
    );
    CREATE TABLE user_word_progress(
      user_id TEXT NOT NULL,
      vocabulary_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      repetitions INTEGER NOT NULL,
      correct_streak INTEGER NOT NULL,
      last_reviewed_at TEXT,
      next_review_at TEXT,
      PRIMARY KEY(user_id,vocabulary_id)
    );
    CREATE TABLE user_exercise_events(
      user_id TEXT, exercise_key TEXT, skill_key TEXT,
      is_correct INTEGER, response_ms INTEGER, hint_used INTEGER
    );
    CREATE TABLE user_skill_memory(
      user_id TEXT NOT NULL, skill_key TEXT NOT NULL,
      half_life_hours REAL NOT NULL, attempts INTEGER NOT NULL,
      correct INTEGER NOT NULL, wrong INTEGER NOT NULL,
      last_practiced_at TEXT, next_review_at TEXT,
      last_response_ms INTEGER, last_hint_used INTEGER,
      estimated_recall REAL, updated_at TEXT,
      PRIMARY KEY(user_id,skill_key)
    );
    CREATE TABLE user_skill_state(
      user_id TEXT NOT NULL, skill_key TEXT NOT NULL, strength REAL NOT NULL,
      attempts INTEGER NOT NULL, correct INTEGER NOT NULL, updated_at TEXT,
      PRIMARY KEY(user_id,skill_key)
    );
    CREATE TABLE skill_difficulty(
      skill_key TEXT PRIMARY KEY, difficulty REAL NOT NULL,
      attempts INTEGER NOT NULL, correct INTEGER NOT NULL, updated_at TEXT
    );
    INSERT INTO lesson_session_items(id,answered) VALUES(7,0);
  `);
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            sql,
            values,
            async first() {
              return sqlite.prepare(sql).get(...values) ?? null;
            },
            async run() {
              const result = sqlite.prepare(sql).run(...values);
              return { meta: { changes: Number(result.changes) } };
            }
          };
        }
      };
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = statements.map(statement => {
          const result = sqlite.prepare(statement.sql).run(...statement.values);
          return { meta: { changes: Number(result.changes) } };
        });
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    get(sql, ...values) {
      return sqlite.prepare(sql).get(...values) ?? null;
    },
    close() { sqlite.close(); }
  };
  return db;
}

async function makeAnswerBatch(db, token) {
  const itemId = 7;
  const skillKey = "word:42";
  const guard = "EXISTS (SELECT 1 FROM lesson_session_items WHERE id=? AND submission_token=?)";
  const statements = [
    db.prepare(`UPDATE lesson_session_items
      SET answered=1,is_correct=1,user_answer='hello',submission_token=?
      WHERE id=? AND answered=0`).bind(token,itemId),
    db.prepare(`INSERT INTO user_word_progress
      (user_id,vocabulary_id,status,repetitions,correct_streak,last_reviewed_at)
      SELECT ?,?,'learning',1,1,CURRENT_TIMESTAMP WHERE ${guard}
      ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET
        repetitions=user_word_progress.repetitions+1,
        correct_streak=user_word_progress.correct_streak+1,
        last_reviewed_at=CURRENT_TIMESTAMP`).bind("u",42,itemId,token),
    db.prepare(`INSERT INTO user_exercise_events
      (user_id,exercise_key,skill_key,is_correct,response_ms,hint_used)
      SELECT ?,?,?,1,900,0 WHERE ${guard}`).bind("u","7",skillKey,itemId,token),
    ...await prepareLearningAttemptStatements(db,{
      userId:"u",skillKey,isCorrect:true,responseMs:900,hintUsed:false,
      claimItemId:itemId,claimToken:token
    }),
    ...await prepareIrtLiteStatements(db,{
      userId:"u",skillKey,isCorrect:true,claimItemId:itemId,claimToken:token
    })
  ];
  return statements;
}

test("answer claim, progress, event, memory and IRT commit as one batch", async () => {
  const db = makeD1();
  try {
    const results = await db.batch(await makeAnswerBatch(db,"claim-one"));
    assert.equal(results[0].meta.changes,1);
    assert.equal(db.get("SELECT answered FROM lesson_session_items WHERE id=7").answered,1);
    assert.equal(db.get("SELECT attempts FROM user_skill_memory WHERE user_id='u' AND skill_key='word:42'").attempts,1);
    assert.equal(db.get("SELECT attempts FROM user_skill_state WHERE user_id='u' AND skill_key='word:42'").attempts,1);
    assert.equal(db.get("SELECT attempts FROM skill_difficulty WHERE skill_key='word:42'").attempts,1);
    assert.equal(db.get("SELECT COUNT(*) AS n FROM user_exercise_events").n,1);
    assert.equal(db.get("SELECT repetitions FROM user_word_progress WHERE user_id='u' AND vocabulary_id=42").repetitions,1);

    const duplicate = await db.batch(await makeAnswerBatch(db,"claim-two"));
    assert.equal(duplicate[0].meta.changes,0);
    assert.equal(db.get("SELECT attempts FROM user_skill_memory WHERE user_id='u' AND skill_key='word:42'").attempts,1);
    assert.equal(db.get("SELECT COUNT(*) AS n FROM user_exercise_events").n,1);
  } finally {
    db.close();
  }
});

test("a failed side effect rolls back the answer claim and every prior write", async () => {
  const db = makeD1();
  try {
    const statements = await makeAnswerBatch(db,"claim-failure");
    statements.push(db.prepare("INSERT INTO table_that_does_not_exist(value) VALUES(1)").bind());
    await assert.rejects(() => db.batch(statements));
    assert.equal(db.get("SELECT answered FROM lesson_session_items WHERE id=7").answered,0);
    assert.equal(db.get("SELECT COUNT(*) AS n FROM user_skill_memory").n,0);
    assert.equal(db.get("SELECT COUNT(*) AS n FROM user_exercise_events").n,0);
    assert.equal(db.get("SELECT COUNT(*) AS n FROM user_word_progress").n,0);
  } finally {
    db.close();
  }
});

test("concurrent prepared memory updates compound instead of overwriting", async () => {
  const db = makeD1();
  try {
    await db.prepare("UPDATE lesson_session_items SET submission_token=? WHERE id=?")
      .bind("shared-claim",7).run();
    // Both handlers read the same pre-commit state, as can happen when two
    // different questions for the same skill are answered concurrently.
    const [first, second] = await Promise.all([
      prepareLearningAttemptStatements(db,{
        userId:"u",skillKey:"word:42",isCorrect:true,responseMs:900,
        claimItemId:7,claimToken:"shared-claim"
      }),
      prepareLearningAttemptStatements(db,{
        userId:"u",skillKey:"word:42",isCorrect:true,responseMs:900,
        claimItemId:7,claimToken:"shared-claim"
      })
    ]);
    const update = calculateMemoryUpdate({prior:null,isCorrect:true,responseMs:900});
    const factor = update.nextHalfLife / 24;
    await db.batch([...first,...second]);
    const row = db.get("SELECT half_life_hours,attempts FROM user_skill_memory WHERE user_id='u' AND skill_key='word:42'");
    assert.equal(row.attempts,2);
    assert.ok(Math.abs(row.half_life_hours - 24 * factor * factor) < 0.001);
  } finally {
    db.close();
  }
});
