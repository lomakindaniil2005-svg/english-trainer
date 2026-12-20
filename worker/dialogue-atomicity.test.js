import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { prepareIrtLiteStatements } from "./learning.js";

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec([
    "CREATE TABLE dialogue_sessions(id TEXT PRIMARY KEY,user_id TEXT,status TEXT,current_turn INTEGER,correct_answers INTEGER,attempt_version INTEGER,last_submission_token TEXT)",
    "CREATE TABLE dialogue_attempts(id INTEGER PRIMARY KEY,session_id TEXT,turn_id INTEGER,user_answer TEXT,is_correct INTEGER)",
    "CREATE TABLE user_exercise_events(id INTEGER PRIMARY KEY,user_id TEXT,exercise_key TEXT,skill_key TEXT,is_correct INTEGER)",
    "CREATE TABLE user_skill_state(user_id TEXT,skill_key TEXT,strength REAL,attempts INTEGER,correct INTEGER,updated_at TEXT,PRIMARY KEY(user_id,skill_key))",
    "CREATE TABLE skill_difficulty(skill_key TEXT PRIMARY KEY,difficulty REAL,attempts INTEGER,correct INTEGER,updated_at TEXT)",
    "INSERT INTO dialogue_sessions VALUES('s','u','active',1,0,0,NULL)"
  ].join(";"));
  return {
    prepare(sql) { return { bind(...values) { return { sql, values, first() { return sqlite.prepare(sql).get(...values) ?? null; } }; } }; },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try { const results=statements.map(x=>({meta:{changes:Number(sqlite.prepare(x.sql).run(...x.values).changes)}})); sqlite.exec("COMMIT"); return results; }
      catch(error) { sqlite.exec("ROLLBACK"); throw error; }
    },
    get(sql,...values) { return sqlite.prepare(sql).get(...values) ?? null; },
    close() { sqlite.close(); }
  };
}

function answerBatch(db, version, answer, correct, token="token-"+(version+1)) {
  const nextVersion=version+1,nextTurn=correct?2:1;
  const guard="EXISTS (SELECT 1 FROM dialogue_sessions WHERE id=? AND user_id='u' AND status='active' AND attempt_version=? AND last_submission_token=? AND current_turn=?)";
  const values=["s",nextVersion,token,nextTurn];
  return [
    db.prepare("UPDATE dialogue_sessions SET attempt_version=?,last_submission_token=?,current_turn=?,correct_answers=correct_answers+? WHERE id='s' AND user_id='u' AND status='active' AND current_turn=1 AND attempt_version=?").bind(nextVersion,token,nextTurn,correct?1:0,version),
    db.prepare("INSERT INTO dialogue_attempts(session_id,turn_id,user_answer,is_correct) SELECT 's',1,?,? WHERE "+guard).bind(answer,correct?1:0,...values),
    db.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct) SELECT 'u',?,?,? WHERE "+guard).bind("dialogue:s:"+nextVersion,"conversation:test",correct?1:0,...values)
  ];
}

test("only one stale concurrent dialogue submission can claim a turn", async()=>{
  const db=makeDb();
  try {
    const [a,b]=await Promise.all([db.batch(answerBatch(db,0,"first",true,"token-first")),db.batch(answerBatch(db,0,"duplicate",true,"token-second"))]);
    assert.equal(a[0].meta.changes+b[0].meta.changes,1);
    assert.equal(db.get("SELECT COUNT(*) n FROM dialogue_attempts").n,1);
    assert.equal(db.get("SELECT COUNT(*) n FROM user_exercise_events").n,1);
    assert.equal(db.get("SELECT current_turn FROM dialogue_sessions WHERE id='s'").current_turn,2);
  } finally { db.close(); }
});

test("incorrect answers are recorded once and keep the same turn available for retry", async()=>{
  const db=makeDb();
  try {
    const result=await db.batch(answerBatch(db,0,"wrong",false));
    assert.equal(result[0].meta.changes,1);
    assert.equal(db.get("SELECT current_turn FROM dialogue_sessions WHERE id='s'").current_turn,1);
    assert.equal(db.get("SELECT attempt_version FROM dialogue_sessions WHERE id='s'").attempt_version,1);
    assert.equal(db.get("SELECT COUNT(*) n FROM dialogue_attempts").n,1);
    const retry=await db.batch(answerBatch(db,1,"right",true));
    assert.equal(retry[0].meta.changes,1);
    assert.equal(db.get("SELECT current_turn FROM dialogue_sessions WHERE id='s'").current_turn,2);
    assert.equal(db.get("SELECT COUNT(*) n FROM dialogue_attempts").n,2);
  } finally { db.close(); }
});

test("dialogue IRT writes are guarded by the claimed attempt version", async()=>{
  const db=makeDb();
  try {
    await db.batch(answerBatch(db,0,"right",true));
    const statements=await prepareIrtLiteStatements(db,{userId:"u",skillKey:"conversation:test",isCorrect:true,claimSessionId:"s",claimAttemptVersion:1,claimSessionToken:"token-1"});
    await db.batch(statements);
    assert.equal(db.get("SELECT attempts FROM user_skill_state WHERE user_id='u' AND skill_key='conversation:test'").attempts,1);
    assert.equal(db.get("SELECT attempts FROM skill_difficulty WHERE skill_key='conversation:test'").attempts,1);
    const stale=await prepareIrtLiteStatements(db,{userId:"u",skillKey:"conversation:test",isCorrect:true,claimSessionId:"s",claimAttemptVersion:0,claimSessionToken:"stale"});
    await db.batch(stale);
    assert.equal(db.get("SELECT attempts FROM user_skill_state WHERE user_id='u' AND skill_key='conversation:test'").attempts,1);
  } finally { db.close(); }
});
