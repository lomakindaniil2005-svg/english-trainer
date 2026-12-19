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
export function buildClozeExercise({ word, exampleSentence }) {
  const target = String(word || "").trim();
  const sentence = String(exampleSentence || "");
  if (!target || !sentence) return null;
  const pattern = new RegExp("(^|[^\\p{L}\\p{N}])(" + escapeRegExp(target) + ")(?=$|[^\\p{L}\\p{N}])", "iu");
  if (!pattern.test(sentence)) return null;
  return {
    prompt: "Вставь пропущенное слово: " + sentence.replace(pattern, "$1_____")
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


/**
 * Build a pedagogically ordered vocabulary sequence.
 * A core lesson first builds recognition, then requires active recall,
 * then applies a small subset in context and listening. It does not assign
 * one random exercise type to each unrelated word.
 */
export function buildVocabularyPracticePlan(words, distractors = [], mode = "core") {
  const limits = { core: 5, test: 8, review: 10, listening: 5, legendary: 5 };
  const ordered = Array.isArray(words) ? words : [];
  let selected;
  if (mode === "core") {
    const fresh = ordered.filter(word => !word.progress_status || word.progress_status === "new");
    const due = ordered.filter(word => Number(word.is_due) === 1 && word.progress_status !== "new");
    selected = [...fresh.slice(0, 4), ...due.slice(0, 1)];
    for (const word of ordered) {
      if (selected.length >= limits.core) break;
      if (!selected.some(item => item.id === word.id)) selected.push(word);
    }
  } else {
    selected = ordered.slice(0, limits[mode] || 5);
  }
  const makeQuestion = (word, type) => {
    const cloze = type === "cloze"
      ? buildClozeExercise({ word: word.word, exampleSentence: word.example_sentence })
      : null;
    if (type === "cloze" && !cloze) return null;
    const answer = type === "recognize" ? word.translation : word.word;
    const prompt = type === "recognize"
      ? "Выбери перевод слова: " + word.word
      : type === "word_bank"
        ? "Выбери английское слово по переводу: " + word.translation
        : type === "listen"
          ? "Прослушай произношение и выбери слово: " + word.translation
          : cloze.prompt;
    const candidates = [...selected, ...(Array.isArray(distractors) ? distractors : [])]
      .filter(item => item.id !== word.id && item.part_of_speech === word.part_of_speech && item.level === word.level);
    const pool = type === "recognize"
      ? candidates.map(item => item.translation)
      : candidates.map(item => item.word);
    return {
      id: word.id,
      vocabulary_id: word.id,
      type,
      prompt,
      answer,
      options: buildChoiceOptions(answer, pool, 4),
      example: word.example_sentence || null
    };
  };

  if (mode === "listening") {
    return selected.map(word => makeQuestion(word, "listen")).filter(Boolean);
  }
  if (mode === "review") {
    return selected.map(word => makeQuestion(word,
      Number(word.correct_streak || 0) >= 2 ? "word_bank" : "recognize"
    )).filter(Boolean);
  }
  if (mode === "test") {
    const questions = selected.map(word => makeQuestion(word, "word_bank")).filter(Boolean);
    for (const word of selected.filter(item => item.example_sentence).slice(0, 2)) {
      const question = makeQuestion(word, "cloze");
      if (question) questions.push(question);
    }
    return questions;
  }

  const questions = [];
  const firstPass = mode === "legendary" ? "word_bank" : "recognize";
  for (const word of selected) questions.push(makeQuestion(word, firstPass));
  if (mode !== "legendary") {
    for (const word of selected) questions.push(makeQuestion(word, "word_bank"));
  }
  const contextual = selected.filter(word => word.example_sentence && String(word.example_sentence).trim());
  for (const word of contextual.slice(0, 2)) {
    const question = makeQuestion(word, "cloze");
    if (question) questions.push(question);
  }
  if (mode !== "legendary") {
    for (const word of selected.slice(0, 2)) questions.push(makeQuestion(word, "listen"));
  }
  return questions.filter(Boolean);
}

/** Do not disclose the target or its translation after an incorrect lesson answer. */
export function buildLessonAnswerResponse({ correct, expected, translation, example = null, hearts = 5, isGrammar = false }) {
  const response = {
    correct: Boolean(correct),
    hearts,
    feedback: correct ? "Верно!" : isGrammar ? "Ответ пока не засчитан. Вернись к правилу и попробуй ещё раз." : "Ответ пока не засчитан. Вспомни значение слова и попробуй ещё раз."
  };
  if (correct) {
    response.expected = expected;
    response.translation = translation;
    response.example = example;
  }
  return response;
}

/** Return retry guidance without exposing the dialogue's expected answer. */
export function buildDialogueRetryResponse(turn, position, total) {
  return {
    correct: false,
    hint: turn?.hint || null,
    feedback: "Ответ пока не засчитан. Используй подсказку как направление и попробуй сформулировать реплику ещё раз.",
    position,
    total
  };
}
