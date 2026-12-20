import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./index.js", import.meta.url), "utf8");
const start = source.indexOf('} else if (text.startsWith("/progress")) {');
const end = source.indexOf('} else if (text.startsWith("/leaderboard")) {', start);
const route = source.slice(start, end);

test("Telegram progress reports today's completed words using learner local date", () => {
  assert.ok(start >= 0 && end > start);
  assert.match(route, /getUserLocalDate\(user, env\.DEFAULT_TIMEZONE\)/);
  assert.match(route, /INSERT OR IGNORE INTO daily_assignments/);
  assert.match(route, /SELECT words_completed,words_target FROM daily_assignments/);
  assert.match(route, /Сегодня: .*daily\?\.words_completed/);
  assert.doesNotMatch(route, /Цель в день:/);
});
