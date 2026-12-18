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
