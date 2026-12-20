import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./index.js", import.meta.url), "utf8");
const completion = source.slice(source.indexOf('if(request.method==="POST"&&url.pathname==="/api/session/complete")'));
const streak = completion.slice(completion.indexOf("INSERT INTO user_streaks"), completion.indexOf("INSERT OR IGNORE INTO daily_assignments"));

test("lesson streak boundaries use the learner local date, not UTC date", () => {
  assert.match(completion, /const dailyDate=getUserLocalDate\(user,env\.DEFAULT_TIMEZONE\)/);
  assert.match(completion, /previousDailyDate\.setUTCDate\(previousDailyDate\.getUTCDate\(\)-1\)/);
  assert.match(streak, /SELECT \?,1,1,\?/);
  assert.match(streak, /last_activity_date=excluded\.last_activity_date/);
  assert.doesNotMatch(streak, /date\('now'/);
});
