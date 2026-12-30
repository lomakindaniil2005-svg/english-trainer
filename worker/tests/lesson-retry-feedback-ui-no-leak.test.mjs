import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../../web/app.js", import.meta.url), "utf8");

test("lesson retry feedback hides expected answer, translation, and example until correct", () => {
  const start = app.indexOf("async function answerPathQuestion(q,answer){");
  const end = app.indexOf("\nasync function finishPathPass()", start);
  assert.notEqual(start, -1, "answerPathQuestion should exist");
  assert.notEqual(end, -1, "answerPathQuestion should have a clear end");
  const handler = app.slice(start, end);

  assert.match(handler, /const exampleHtml=d\.correct&&d\.example\?/);
  assert.match(handler, /const answerDetails=d\.correct\?/);
  assert.match(handler, /\+escapeHtml\(d\.feedback\)\+answerDetails/);
  assert.doesNotMatch(handler, /escapeHtml\(d\.expected\|\|""\)\+"<\/b> — "\+escapeHtml\(d\.translation\|\|""\)/);
});
