import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./index.js", import.meta.url), "utf8");

test("heart recovery is visible on bootstrap and course path", () => {
  const bootstrap = source.slice(source.indexOf('url.pathname === "/api/bootstrap"'), source.indexOf('url.pathname === "/api/settings"'));
  const pathStart = source.indexOf('url.pathname === "/api/path"');
  const path = source.slice(pathStart, source.indexOf('url.pathname === "/api/dialogues"', pathStart));
  const recovery = /UPDATE user_hearts SET hearts=5,updated_at=CURRENT_TIMESTAMP WHERE user_id=\? AND hearts=0 AND updated_at<=datetime\('now','-24 hours'\)/;
  assert.match(bootstrap, recovery);
  assert.match(path, recovery);
});

test("heart regeneration timer starts when the last heart is lost", () => {
  const answer = source.slice(source.indexOf('url.pathname==="/api/session/answer"'), source.indexOf('url.pathname==="/api/session/complete"'));
  assert.match(answer, /UPDATE user_hearts SET hearts=MAX\(0,hearts-1\),updated_at=CASE WHEN hearts=1 THEN CURRENT_TIMESTAMP ELSE updated_at END/);
});

test("zero-heart recovery remains a full refill after 24 hours", () => {
  const start = source.slice(source.indexOf('url.pathname==="/api/session/start"'), source.indexOf('url.pathname==="/api/session/answer"'));
  assert.match(start, /hearts=5,updated_at=CURRENT_TIMESTAMP WHERE user_id=\? AND hearts=0 AND updated_at<=datetime\('now','-24 hours'\)/);
});

test("Telegram feedback does not claim to reveal an answer that the API withholds", () => {
  const telegram = source.slice(source.indexOf("async function answerTelegramLesson"), source.indexOf("async function submitTelegramLessonAnswer"));
  assert.ok(telegram.includes("Пока неверно.</b>"));
  assert.ok(telegram.includes("result.feedback"));
  assert.ok(!telegram.includes("Правильный ответ:"));
  assert.ok(telegram.includes("Сердец:"));
  assert.ok(telegram.includes("result.hearts"));
});
