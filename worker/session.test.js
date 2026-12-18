import test from "node:test";
import assert from "node:assert/strict";
import { claimLessonAnswer } from "./session.js";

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
