import test from "node:test";
import assert from "node:assert/strict";
import { assessDialogueAnswer } from "../dialogue-evaluator.js";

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


test("applies CEFR-calibrated language thresholds without over-penalizing B1", async () => {
  const makeEnv = (overrides = {}) => ({ AI: { run: async () => ({ response: {
    correct: true, ...scores, ...overrides,
    feedback: "Ответ соответствует коммуникативной задаче."
  } }) } });
  const answer = "I think it is useful because it saves time.";

  const b1 = await assessDialogueAnswer(makeEnv({
    grammar: 48, vocabulary: 42, naturalness: 43
  }), { level: "B1", turn, answer });
  assert.equal(b1.correct, true);

  const b2 = await assessDialogueAnswer(makeEnv({
    grammar: 48, vocabulary: 42, naturalness: 43
  }), { level: "B2", turn, answer });
  assert.equal(b2.correct, false);
  assert.equal(b2.available, true);

  const c1 = await assessDialogueAnswer(makeEnv({
    grammar: 64, vocabulary: 75, naturalness: 75
  }), { level: "C1", turn, answer });
  assert.equal(c1.correct, false);
});

test("does not accept a high-scoring answer when task fulfilment is insufficient", async () => {
  const env = { AI: { run: async () => ({ response: {
    correct: true, ...scores, task_fulfilment: 69,
    feedback: "Ответ не полностью выполняет задание."
  } }) } };
  const result = await assessDialogueAnswer(env, {
    level: "B1", turn, answer: "Remote work is useful."
  });
  assert.equal(result.correct, false);
});
