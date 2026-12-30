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

  assert.match(handler, /const exampleHtml=d\\.correct&&d\\.example\\?/);
  assert.match(handler, /const answerDetails=d\\.correct\\?/);
  assert.match(handler, /escapeHtml\\(d\\.expected\\|\\|""\\)[\\s\\S]*escapeHtml\\(d\\.translation\\|\\|""\\)/);
  assert.match(handler, /escapeHtml\\(d\\.feedback\\)\\+answerDetails/);
  assert.match(handler, /const answerDetails=d\\.correct\\?[\\s\\S]*:"";/);
  assert.match(handler, /body\\.insertAdjacentHTML\\([\\s\\S]*answerDetails/);
});
