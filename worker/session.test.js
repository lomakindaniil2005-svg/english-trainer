import test from "node:test";
import assert from "node:assert/strict";
import { claimLessonAnswer, buildClozeExercise, buildChoiceOptions, buildVocabularyPracticePlan, buildDialogueRetryResponse, buildLessonAnswerResponse } from "./session.js";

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


test("cloze exercise masks the target without revealing its translation", () => {
  assert.deepEqual(buildClozeExercise({word:"elephant",translation:"слон",exampleSentence:"An elephant is a very big animal."}), {prompt:"Вставь пропущенное слово: An _____ is a very big animal."});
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


const sampleWords = [
  {id:1,word:"apple",translation:"яблоко",part_of_speech:"noun",level:"A1",example_sentence:"I eat an apple."},
  {id:2,word:"bread",translation:"хлеб",part_of_speech:"noun",level:"A1",example_sentence:"We buy bread."},
  {id:3,word:"water",translation:"вода",part_of_speech:"noun",level:"A1",example_sentence:"Drink some water."}
];

test("core lesson teaches recognition before active recall, then applies and listens", () => {
  const plan = buildVocabularyPracticePlan(sampleWords, [], "core");
  assert.deepEqual(plan.slice(0, 3).map(item => item.type), ["recognize", "recognize", "recognize"]);
  assert.deepEqual(plan.slice(3, 6).map(item => item.type), ["word_bank", "word_bank", "word_bank"]);
  assert.deepEqual(plan.slice(6).map(item => item.type), ["cloze", "cloze", "listen", "listen"]);
  assert.equal(plan[0].answer, "яблоко");
  assert.equal(plan[3].answer, "apple");
});

test("review uses recall strength to choose a more active prompt", () => {
  const words = [
    {...sampleWords[0], correct_streak: 0},
    {...sampleWords[1], correct_streak: 3}
  ];
  const plan = buildVocabularyPracticePlan(words, [], "review");
  assert.deepEqual(plan.map(item => item.type), ["recognize", "word_bank"]);
});

test("listening mode contains only listening exercises", () => {
  const plan = buildVocabularyPracticePlan(sampleWords, [], "listening");
  assert.equal(plan.length, 3);
  assert.ok(plan.every(item => item.type === "listen"));
});

test("test mode checks active recall and context without revealing answers", () => {
  const plan = buildVocabularyPracticePlan(sampleWords, [], "test");
  assert.deepEqual(plan.map(item => item.type), ["word_bank", "word_bank", "word_bank", "cloze", "cloze"]);
  assert.ok(plan.every(item => !("hint" in item)));
});

test("core lesson includes due review after fresh target words", () => {
  const words = [
    {...sampleWords[0], progress_status:"new", is_due:0},
    {...sampleWords[1], progress_status:"new", is_due:0},
    {...sampleWords[2], progress_status:"learning", is_due:1, correct_streak:1}
  ];
  const plan = buildVocabularyPracticePlan(words, [], "core");
  assert.deepEqual(plan.slice(0, 3).map(item => item.vocabulary_id), [1, 2, 3]);
});


test("dialogue retry gives guidance but never returns the expected answer", () => {
  const response = buildDialogueRetryResponse({expected_answer:"My name is Alex.",hint:"Start with a greeting."}, 2, 5);
  assert.equal(response.correct, false);
  assert.equal(response.hint, "Start with a greeting.");
  assert.equal("expected" in response, false);
  assert.equal("expected_answer" in response, false);
});


test("incorrect lesson answer feedback never reveals the expected answer or its translation", () => {
  const response = buildLessonAnswerResponse({correct:false,expected:"letter",translation:"буква",example:"A letter can represent one or more sounds.",hearts:4});
  assert.equal(response.correct,false);
  assert.equal(response.hearts,4);
  assert.equal("expected" in response,false);
  assert.equal("translation" in response,false);
  assert.equal("example" in response,false);
});

test("correct lesson answer feedback includes the answer and teaching example", () => {
  const response = buildLessonAnswerResponse({correct:true,expected:"letter",translation:"буква",example:"A letter can represent one or more sounds.",hearts:5});
  assert.equal(response.expected,"letter");
  assert.equal(response.translation,"буква");
  assert.equal(response.example,"A letter can represent one or more sounds.");
});


test("cloze exercises never include answer-revealing hint fields", () => {
  const plan = buildVocabularyPracticePlan(sampleWords, [], "test");
  const cloze = plan.filter(item => item.type === "cloze");
  assert.ok(cloze.length > 0);
  assert.ok(cloze.every(item => !("hint" in item)));
  assert.ok(cloze.every(item => !("translation" in item)));
});
