import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./index.js", import.meta.url), "utf8");
const start = source.indexOf('if (request.method === "POST" && url.pathname === "/api/word-progress")');
const end = source.indexOf('if (request.method === "POST" && url.pathname === "/api/dialogue/transcribe")', start);
const route = source.slice(start, end);

test("newly learned Mini App words update the learner-local daily goal atomically", () => {
  assert.ok(start >= 0 && end > start);
  assert.match(route, /const dailyDate=getUserLocalDate\(user,env\.DEFAULT_TIMEZONE\)/);
  assert.match(route, /INSERT OR IGNORE INTO daily_assignments/);
  assert.match(route, /INSERT OR IGNORE INTO daily_word_log/);
  assert.match(route, /SELECT \?,\?,\? WHERE EXISTS \(SELECT 1 FROM user_word_progress/);
  assert.match(route, /last_reviewed_at=\?/);
  assert.match(route, /UPDATE daily_assignments SET words_completed=MIN\(words_target,/);
  assert.match(route, /before:\[/);
  assert.ok(route.indexOf("INSERT INTO user_word_progress") < route.indexOf("INSERT OR IGNORE INTO daily_word_log"));
  assert.ok(route.indexOf("INSERT OR IGNORE INTO daily_word_log") < route.indexOf("UPDATE daily_assignments"));
  assert.ok(route.indexOf("UPDATE daily_assignments") < route.indexOf("guardSql:"));
});

test("word progress retains one-time XP award key across clients", () => {
  assert.match(route, /awardKey:"word-learned:"\+user\.id\+":"\+wordId/);
  assert.match(route, /xpDelta:5/);
});
