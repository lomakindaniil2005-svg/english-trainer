import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../index.js", import.meta.url), "utf8");
const start = source.indexOf('if(request.method==="POST"&&url.pathname==="/api/dialogue/answer")');
const end = source.indexOf('if(request.method==="POST"&&url.pathname==="/api/dialogue/complete")', start);
assert.ok(start >= 0 && end > start, "dialogue answer route must remain identifiable");
const route = source.slice(start, end);

test("incorrect semantic dialogue attempts never forward model feedback that could reveal an answer", () => {
  assert.match(route, /if\(!ok\)\s*\{[\s\S]*?buildDialogueRetryResponse\(turn,session\.current_turn,session\.total_turns\)/);
  assert.doesNotMatch(route, /retry\.feedback\s*=\s*semanticAssessment\.feedback/);
  assert.match(route, /if\(semanticAssessment\)retry\.assessment=semanticAssessment\.scores/);
});
