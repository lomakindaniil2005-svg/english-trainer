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

  assert.ok(handler.includes("const exampleHtml=d.correct&&d.example?"), "examples must be gated by a correct answer");
  assert.ok(handler.includes("const answerDetails=d.correct?"), "answer details must be gated by a correct answer");
  assert.ok(handler.includes('escapeHtml(d.expected||"")'), "correct feedback should retain the expected answer");
  assert.ok(handler.includes('escapeHtml(d.translation||"")'), "correct feedback should retain the translation");
  assert.ok(handler.includes('escapeHtml(d.feedback)+answerDetails'), "feedback must append only the gated details");
  assert.ok(handler.includes("answerDetails+'</div>") || handler.includes("answerDetails+"), "rendering must use the gated answer details");
});
