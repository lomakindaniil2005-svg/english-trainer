import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { awardXp } from "./xp.js";

function makeD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    CREATE TABLE lesson_sessions(id TEXT PRIMARY KEY,user_id TEXT,status TEXT,completed_at TEXT,correct_answers INTEGER,total_questions INTEGER);
    CREATE TABLE lesson_tests(id INTEGER PRIMARY KEY,lesson_id INTEGER,user_id TEXT,score INTEGER,total_questions INTEGER,passed INTEGER);
    CREATE TABLE user_streaks(user_id TEXT PRIMARY KEY,current_streak INTEGER,longest_streak INTEGER,last_activity_date TEXT);
    CREATE TABLE daily_assignments(user_id TEXT,assignment_date TEXT,words_target INTEGER,words_completed INTEGER,PRIMARY KEY(user_id,assignment_date));
    CREATE TABLE daily_word_log(user_id TEXT,assignment_date TEXT,vocabulary_id INTEGER,PRIMARY KEY(user_id,assignment_date,vocabulary_id));
    CREATE TABLE xp_awards(award_key TEXT PRIMARY KEY,user_id TEXT,activity_type TEXT,xp_delta INTEGER,metadata_json TEXT,created_at TEXT);
    CREATE TABLE user_activity(id INTEGER PRIMARY KEY,user_id TEXT,activity_type TEXT,xp_delta INTEGER,metadata_json TEXT,created_at TEXT);
    CREATE TABLE lesson_session_items(id INTEGER PRIMARY KEY,session_id TEXT,vocabulary_id INTEGER,grammar_question_id INTEGER);
    INSERT INTO lesson_sessions VALUES('s1','u1','active',NULL,0,2);
    INSERT INTO lesson_session_items VALUES(1,'s1',101,NULL);
    INSERT INTO lesson_session_items VALUES(2,'s1',102,NULL);
  `);
  return {
    prepare(sql) {
      return { bind(...values) { return { sql, values }; } };
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results=statements.map(s=>{
          const r=sqlite.prepare(s.sql).run(...s.values);
          return {meta:{changes:Number(r.changes)}};
        });
        sqlite.exec("COMMIT");
        return results;
      } catch(error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
    get(sql,...values) { return sqlite.prepare(sql).get(...values) ?? null; },
    close() { sqlite.close(); }
  };
}

function completionWrites(db, fail=false) {
  const at="2026-12-19T08:00:00.000Z";
  const guard="EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)";
  const before=[
    db.prepare("UPDATE lesson_sessions SET status='completed',correct_answers=2,total_questions=2,completed_at=? WHERE id=? AND user_id=? AND status='active'")
      .bind(at,"s1","u1"),
    db.prepare("INSERT INTO lesson_tests(lesson_id,user_id,score,total_questions,passed) SELECT ?,?,?,?,1 WHERE "+guard)
      .bind(10,"u1",2,2,"s1","u1",at),
    db.prepare("INSERT INTO user_streaks(user_id,current_streak,longest_streak,last_activity_date) SELECT ?,1,1,date('now') WHERE "+guard)
      .bind("u1","s1","u1",at),
    db.prepare("INSERT OR IGNORE INTO daily_assignments(user_id,assignment_date,words_target,words_completed) SELECT ?,?,?,0 WHERE "+guard)
      .bind("u1","2026-12-19",10,"s1","u1",at),
    db.prepare("INSERT OR IGNORE INTO daily_word_log(user_id,assignment_date,vocabulary_id) SELECT ?,?,vocabulary_id FROM lesson_session_items WHERE session_id=? AND grammar_question_id IS NULL AND "+guard)
      .bind("u1","2026-12-19","s1","s1","u1",at)
  ];
  if(fail) before.push(db.prepare("INSERT INTO missing_table(x) VALUES(1)").bind());
  return {before,at,guard};
}

test("lesson completion side effects and XP ledger/mirror commit together", async()=>{
  const db=makeD1();
  try {
    const {before,at,guard}=completionWrites(db);
    const result=await awardXp({DB:db},{
      awardKey:"lesson:s1",userId:"u1",activityType:"lesson_completed",xpDelta:20,
      metadata:{lesson_id:10,score:2,total:2},source:"mini_app",createdAt:at,
      before,guardSql:guard,guardBindings:["s1","u1",at]
    });
    assert.equal(result.awarded,true);
    assert.equal(db.get("SELECT status FROM lesson_sessions WHERE id='s1'").status,"completed");
    assert.equal(db.get("SELECT COUNT(*) n FROM lesson_tests").n,1);
    assert.equal(db.get("SELECT COUNT(*) n FROM user_streaks").n,1);
    assert.equal(db.get("SELECT COUNT(*) n FROM daily_word_log").n,2);
    assert.equal(db.get("SELECT COUNT(*) n FROM xp_awards").n,1);
    assert.equal(db.get("SELECT COUNT(*) n FROM user_activity").n,1);
  } finally { db.close(); }
});

test("completion failure rolls back session, daily effects, XP ledger and mirror", async()=>{
  const db=makeD1();
  try {
    const {before,at,guard}=completionWrites(db,true);
    await assert.rejects(()=>awardXp({DB:db},{
      awardKey:"lesson:s1",userId:"u1",activityType:"lesson_completed",xpDelta:20,
      metadata:{lesson_id:10,score:2,total:2},source:"mini_app",createdAt:at,
      before,guardSql:guard,guardBindings:["s1","u1",at]
    }));
    assert.equal(db.get("SELECT status FROM lesson_sessions WHERE id='s1'").status,"active");
    assert.equal(db.get("SELECT COUNT(*) n FROM lesson_tests").n,0);
    assert.equal(db.get("SELECT COUNT(*) n FROM daily_word_log").n,0);
    assert.equal(db.get("SELECT COUNT(*) n FROM xp_awards").n,0);
    assert.equal(db.get("SELECT COUNT(*) n FROM user_activity").n,0);
  } finally { db.close(); }
});

test("duplicate completion award does not duplicate XP or activity mirror", async()=>{
  const db=makeD1();
  try {
    const first=completionWrites(db);
    await awardXp({DB:db},{awardKey:"lesson:s1",userId:"u1",activityType:"lesson_completed",xpDelta:20,
      metadata:{},createdAt:first.at,before:first.before,guardSql:first.guard,guardBindings:["s1","u1",first.at]});
    const duplicate=await awardXp({DB:db},{awardKey:"lesson:s1",userId:"u1",activityType:"lesson_completed",xpDelta:20,
      metadata:{},createdAt:first.at,guardSql:"EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed')",guardBindings:["s1","u1"]});
    assert.equal(duplicate.awarded,false);
    assert.equal(db.get("SELECT COUNT(*) n FROM xp_awards").n,1);
    assert.equal(db.get("SELECT COUNT(*) n FROM user_activity").n,1);
  } finally { db.close(); }
});
