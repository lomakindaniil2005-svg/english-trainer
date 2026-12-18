import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTelegramAnswer, buildTelegramReviewOptions } from "./telegram-review.js";

test("Telegram answer normalization ignores case and punctuation", () => {
  assert.equal(normalizeTelegramAnswer("  Hello, WORLD! "), "hello world");
});

test("review options include the correct answer exactly once", () => {
  const options = buildTelegramReviewOptions("дом", ["кот", "дом", "сад", "река"]);
  assert.equal(options.filter(x => x === "дом").length, 1);
  assert.ok(options.length <= 4);
});
