import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261221_grammar_checkpoint_ambiguity.sql", import.meta.url),
  "utf8"
);

test("grammar checkpoint prompts disambiguate tense, aspect, routine and article choices", () => {
  const updates = [...migration.matchAll(
    /UPDATE lesson_grammar_questions\s+SET ([\s\S]*?)WHERE id=(\d+) AND lesson_id=(\d+);/g
  )];

  assert.equal(updates.length, 5);
  assert.deepEqual(updates.map(([, , id, lesson]) => [Number(id), Number(lesson)]), [
    [14, 33], [16, 35], [22, 41], [27, 4], [38, 46]
  ]);

  const cases = [
    { id: 14, prompt: "normally ___ to work at eight", explanation: "Present Simple" },
    { id: 16, prompt: "normally ___ up at seven", explanation: "regular routine" },
    { id: 22, prompt: "three reports so far this week", explanation: "unfinished time period" },
    { id: 27, prompt: "busy then, but he is free now", explanation: "places the reported state in the past" },
    { id: 38, prompt: "___ first woman to lead the department", explanation: "ordinal expression" }
  ];

  for (const item of cases) {
    const update = updates.find(([, , id]) => Number(id) === item.id)?.[1] || "";
    assert.ok(update.includes(item.prompt), `question ${item.id} must contain its disambiguating context`);
    assert.ok(update.includes(item.explanation), `question ${item.id} must explain the tested rule`);
  }

  assert.match(updates.find(([, , id]) => Number(id) === 38)?.[1] || "", /correct_answer='the'/);
  assert.doesNotMatch(migration, /UPDATE\s+(users|user_word_progress|user_skill_memory|lesson_sessions|lesson_session_items)/i);
});
