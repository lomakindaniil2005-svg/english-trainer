import test from "node:test";
import assert from "node:assert/strict";
import { claimLessonAnswer, buildClozeExercise, buildChoiceOptions } from "./session.js";

function makeDb(initiallyAnswered = false) {
  let answered = initiallyAnswered ? 1 : 0;
  let writes = 0;
  return {
    get writes() { return writes; },
    prepare(sql) {
      assert.match(sql, /WHERE id=\? AND answered=0/);
      return {
        bind(correct, answer, id) {
          assert.equal(correct, 1);
          assert.equal(answer, "hello");
          assert.equal(id, 42);
          return {
            async run() {
              writes += 1;
              if (answered) return { meta: { changes: 0 } };
              answered = 1;
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
}

test("first submission atomically claims an unanswered item", async () => {
  const db = makeDb();
  assert.equal(await claimLessonAnswer(db, {
    itemId: 42, isCorrect: true, answer: "hello"
  }), true);
  assert.equal(db.writes, 1);
});

test("repeated submission cannot claim an already answered item", async () => {
  const db = makeDb(true);
  assert.equal(await claimLessonAnswer(db, {
    itemId: 42, isCorrect: true, answer: "hello"
  }), false);
  assert.equal(db.writes, 1);
});

test("only one of two concurrent claims succeeds", async () => {
  const db = makeDb();
  const results = await Promise.all([
    claimLessonAnswer(db, { itemId: 42, isCorrect: true, answer: "hello" }),
    claimLessonAnswer(db, { itemId: 42, isCorrect: true, answer: "hello" })
  ]);
  assert.equal(results.filter(Boolean).length, 1);
});


test("cloze exercise includes a translation hint and masks case-insensitively", () => {
  assert.deepEqual(buildClozeExercise({word:"elephant",translation:"слон",exampleSentence:"An elephant is a very big animal."}), {prompt:"Вставь пропущенное слово: An _____ is a very big animal.",hint:"Перевод пропущенного слова: слон"});
});

test("cloze target must match a whole word, not part of another word", () => {
  assert.equal(buildClozeExercise({word:"nim",translation:"часть слова",exampleSentence:"An elephant is a very big animal."}), null);
});

test("cloze generation declines when the target is absent", () => {
  assert.equal(buildClozeExercise({word:"elephant",translation:"слон",exampleSentence:"A whale is a very big animal."}), null);
});

test("choice options always include the answer once and exclude duplicate distractors", () => {
  const options = buildChoiceOptions("elephant", ["cat", "dog", "cat", "ELEPHANT", "horse"], 4);
  assert.equal(options.length, 4);
  assert.equal(options.filter(x => x.toLowerCase() === "elephant").length, 1);
  assert.ok(options.includes("elephant"));
});
