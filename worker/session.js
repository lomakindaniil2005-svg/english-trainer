/**
 * Atomically claims a lesson item for one answer submission.
 * D1 serializes the conditional UPDATE; only the request that changes
 * answered from 0 to 1 is allowed to award progress, XP or memory updates.
 */
export async function claimLessonAnswer(db, { itemId, isCorrect, answer }) {
  const result = await db.prepare(
    "UPDATE lesson_session_items SET answered=1,is_correct=?,user_answer=? WHERE id=? AND answered=0"
  ).bind(isCorrect ? 1 : 0, String(answer ?? ""), itemId).run();

  return Number(result?.meta?.changes || 0) === 1;
}


function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Build a cloze only when the target appears as a complete word/phrase. */
export function buildClozeExercise({ word, translation, exampleSentence }) {
  const target = String(word || "").trim();
  const sentence = String(exampleSentence || "");
  if (!target || !sentence) return null;
  const pattern = new RegExp("(^|[^\\p{L}\\p{N}])(" + escapeRegExp(target) + ")(?=$|[^\\p{L}\\p{N}])", "iu");
  if (!pattern.test(sentence)) return null;
  return {
    prompt: "Вставь пропущенное слово: " + sentence.replace(pattern, "$1_____"),
    hint: translation ? "Перевод пропущенного слова: " + String(translation) : null
  };
}

/** Build a multiple-choice list with the correct answer included exactly once. */
export function buildChoiceOptions(correctAnswer, distractors = [], limit = 4) {
  const correct = String(correctAnswer ?? "").trim();
  if (!correct) return [];
  const seen = new Set([correct.toLocaleLowerCase()]);
  const candidates = [];
  for (const raw of distractors) {
    const value = String(raw ?? "").trim();
    const key = value.toLocaleLowerCase();
    if (!value || seen.has(key)) continue;
    seen.add(key);
    candidates.push(value);
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const options = [correct, ...candidates.slice(0, Math.max(0, limit - 1))];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}
