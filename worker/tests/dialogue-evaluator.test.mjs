import test from "node:test";
import assert from "node:assert/strict";
import { assessDialogueAnswer, normalizeDialogueAnswer } from "../dialogue-evaluator.js";

const turn = {
  bot_message: "What do you think about working from home?",
  task_ru: "Вырази мнение и назови одну причину.",
  expected_answer: "I think it is useful because it saves commuting time.",
  accepted_answers_json: JSON.stringify(["In my opinion, remote work is helpful because I save time."])
};
const scores = {
  task_fulfilment: 90, meaning: 92, grammar: 82,
  vocabulary: 78, naturalness: 85
};

test("accepts a semantically valid paraphrase at B1", async () => {
  const env = { AI: { run: async (_model, input) => {
    assert.equal(input.temperature, 0);
    assert.equal(input.response_format.type, "json_schema");
    return { response: { correct: true, ...scores, feedback: "Ты выразил мнение и привёл понятную причину." } };
  } } };
  const result = await assessDialogueAnswer(env, {
    level: "B1", turn, answer: "Remote work is great because I don't waste time travelling."
  });
  assert.equal(result.available, true);
  assert.equal(result.correct, true);
  assert.equal(result.scores.meaning, 92);
});

test("does not accept an unrelated but grammatical answer", async () => {
  const env = { AI: { run: async () => ({ response: {
    correct: false, ...scores, task_fulfilment: 10, meaning: 15,
    feedback: "Ответ не раскрывает заданную тему."
  } }) } };
  const result = await assessDialogueAnswer(env, { level: "B2", turn, answer: "The weather is beautiful today." });
  assert.equal(result.available, true);
  assert.equal(result.correct, false);
});

test("fails closed when Workers AI is unavailable", async () => {
  const result = await assessDialogueAnswer({}, { level: "C1", turn, answer: "A valid answer" });
  assert.deepEqual(result, { available: false, reason: "ai_unavailable" });
});

test("fails closed on malformed model output", async () => {
  const env = { AI: { run: async () => ({ response: { correct: true, feedback: "Looks good" } }) } };
  const result = await assessDialogueAnswer(env, { level: "C2", turn, answer: "A valid answer" });
  assert.equal(result.available, false);
});

test("keeps deterministic levels out of semantic evaluation", async () => {
  let called = false;
  const env = { AI: { run: async () => { called = true; return {}; } } };
  const result = await assessDialogueAnswer(env, { level: "A2", turn, answer: "Hello" });
  assert.equal(result.available, false);
  assert.equal(called, false);
});

test("fails closed when the model throws", async () => {
  const env = { AI: { run: async () => { throw new Error("upstream unavailable"); } } };
  const result = await assessDialogueAnswer(env, { level: "B1", turn, answer: "A valid answer" });
  assert.equal(result.available, false);
  assert.equal(result.reason, "model_error");
});


test("normalizes repeated whitespace in deterministic dialogue answers", () => {
  assert.equal(
    normalizeDialogueAnswer("  Hello   there,\nmy friend! "),
    "hello there\nmy friend"
  );
  assert.equal(
    normalizeDialogueAnswer("I   am   ready."),
    normalizeDialogueAnswer("I am ready")
  );
});

test("does not collapse meaningful word boundaries into a different answer", () => {
  assert.notEqual(normalizeDialogueAnswer("a man"), normalizeDialogueAnswer("aman"));
});
