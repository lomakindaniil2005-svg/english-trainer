import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./index.js", import.meta.url), "utf8");
const start = source.indexOf('} else if (text.startsWith("/progress")) {');
const end = source.indexOf('} else if (text.startsWith("/leaderboard")) {', start);
const route = source.slice(start, end);

test("Telegram progress includes current and longest streak", () => {
  assert.ok(start >= 0 && end > start);
  assert.match(route, /SELECT current_streak,longest_streak FROM user_streaks WHERE user_id=\?/);
  assert.match(route, /streak\?\.current_streak/);
  assert.match(route, /streak\?\.longest_streak/);
  assert.match(route, /Серия:/);
  assert.match(route, /рекорд:/);
});
