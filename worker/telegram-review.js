import { scheduleFsrsReview, fsrsModelVersion } from "./adaptive-learning.js";

export function normalizeTelegramAnswer(value) {
  return String(value ?? "").toLowerCase().trim().replace(/[.,!?;:'"“”]/g, "").replace(/\s+/g, " ");
}

export function buildTelegramReviewOptions(correct, distractors) {
  const values = [...new Set([correct, ...(distractors || [])].map(x => String(x || "").trim()).filter(Boolean))];
  return values.sort(() => Math.random() - 0.5).slice(0, 4);
}

async function telegram(method, token, body) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const result = await response.json();
  if (!result.ok) throw new Error(result.description || "Telegram API error");
  return result.result;
}

async function sendMessage(env, chatId, text, replyMarkup) {
  const body = { chat_id: chatId, text, parse_mode: "HTML" };
  if (replyMarkup) body.reply_markup = replyMarkup;
  return telegram("sendMessage", env.TELEGRAM_BOT_TOKEN, body);
}

const escapeHtml = value => String(value ?? "").replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));

export async function startTelegramReview(env, chatId, user) {
  const dailyLimit = Math.min(Number(user.daily_word_goal) || 10, 20);
  await env.DB.prepare("INSERT OR IGNORE INTO daily_assignments(user_id,assignment_date,words_target,words_completed) VALUES(?,date('now'),?,0)")
    .bind(user.id, user.daily_word_goal || 10).run();
  const completed = await env.DB.prepare("SELECT COUNT(*) AS n FROM daily_word_log WHERE user_id=? AND assignment_date=date('now')")
    .bind(user.id).first();
  if ((completed?.n || 0) >= dailyLimit) {
    await sendMessage(env, chatId, "🎉 Дневная цель выполнена! Можно продолжить повторение в приложении или вернуться завтра.");
    return;
  }

  const target = await env.DB.prepare(`SELECT v.id,v.word,v.translation,p.status,p.repetitions,p.correct_streak,
      p.next_review_at,p.last_reviewed_at,p.fsrs_state_json,p.scheduler_version
    FROM vocabulary v
    LEFT JOIN user_word_progress p ON p.vocabulary_id=v.id AND p.user_id=?
    WHERE (p.vocabulary_id IS NULL OR p.status='new' OR p.next_review_at<=datetime('now'))
      AND NOT EXISTS (SELECT 1 FROM daily_word_log d WHERE d.user_id=? AND d.assignment_date=date('now') AND d.vocabulary_id=v.id)
    ORDER BY CASE WHEN p.next_review_at IS NOT NULL AND p.next_review_at<=datetime('now') THEN 0
                  WHEN p.vocabulary_id IS NULL OR p.status='new' THEN 1 ELSE 2 END,
             COALESCE(p.next_review_at,'9999-12-31'),v.unit_number,v.id
    LIMIT 1`).bind(user.id,user.id).first();

  if (!target) {
    await sendMessage(env, chatId, "Пока нет слов для нового занятия. Загляни в приложение: там доступны уроки и повторение.");
    return;
  }

  const distractors = await env.DB.prepare("SELECT translation FROM vocabulary WHERE id<>? AND translation<>? ORDER BY RANDOM() LIMIT 12")
    .bind(target.id,target.translation).all();
  const options = buildTelegramReviewOptions(target.translation, (distractors.results || []).map(x=>x.translation));
  if (options.length < 2) {
    await sendMessage(env, chatId, "Для теста пока недостаточно вариантов перевода. Добавь больше слов в словарь.");
    return;
  }
  await env.DB.prepare("INSERT OR IGNORE INTO user_word_progress(user_id,vocabulary_id,status) VALUES(?,?,'new')")
    .bind(user.id,target.id).run();
  const sessionId = crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO telegram_review_sessions(session_id,user_id,chat_id,vocabulary_id,expected_answer,options_json)
    VALUES(?,?,?,?,?,?)`).bind(sessionId,user.id,String(chatId),target.id,target.translation,JSON.stringify(options)).run();

  const keyboard = { inline_keyboard: options.map((option,index)=>[{text:option,callback_data:`lr:${sessionId}:${index}`}]) };
  const dueAt = target.next_review_at ? new Date(String(target.next_review_at).replace(" ", "T") + (String(target.next_review_at).includes("Z") ? "" : "Z")) : null;
  const kind = dueAt && !Number.isNaN(dueAt.getTime()) && dueAt.getTime() <= Date.now() ? "🔁 Повторим слово" : "📚 Новое слово";
  await sendMessage(env,chatId,`${kind}\n\nЧто означает <b>${escapeHtml(target.word)}</b>?`,keyboard);
}

export async function answerTelegramReview(env, callback, user) {
  const match = /^lr:([0-9a-f-]{36}):(\d)$/.exec(String(callback.data || ""));
  if (!match) return false;
  const [,sessionId,indexText] = match;
  const session = await env.DB.prepare("SELECT * FROM telegram_review_sessions WHERE session_id=? AND user_id=? AND chat_id=?")
    .bind(sessionId,user.id,String(callback.message.chat.id)).first();
  if (!session) {
    await telegram("answerCallbackQuery",env.TELEGRAM_BOT_TOKEN,{callback_query_id:callback.id,text:"Задание уже недоступно.",show_alert:true});
    return true;
  }
  const options = JSON.parse(session.options_json || "[]");
  const index = Number(indexText);
  if (!Number.isInteger(index) || !options[index]) {
    await telegram("answerCallbackQuery",env.TELEGRAM_BOT_TOKEN,{callback_query_id:callback.id,text:"Вариант ответа недоступен.",show_alert:true});
    return true;
  }
  const answer = options[index];
  const correct = normalizeTelegramAnswer(answer) === normalizeTelegramAnswer(session.expected_answer);
  const claim = await env.DB.prepare("UPDATE telegram_review_sessions SET answered=1,user_answer=?,is_correct=?,answered_at=CURRENT_TIMESTAMP WHERE session_id=? AND answered=0")
    .bind(answer,correct?1:0,sessionId).run();
  if (!(claim.meta?.changes > 0)) {
    await telegram("answerCallbackQuery",env.TELEGRAM_BOT_TOKEN,{callback_query_id:callback.id,text:"Ответ уже учтён."});
    return true;
  }
  await telegram("answerCallbackQuery",env.TELEGRAM_BOT_TOKEN,{callback_query_id:callback.id,text:correct?"Верно!":"Запомнили ошибку."});

  const prior = await env.DB.prepare("SELECT * FROM user_word_progress WHERE user_id=? AND vocabulary_id=?")
    .bind(user.id,session.vocabulary_id).first();
  const scheduled = scheduleFsrsReview(prior,correct,new Date(),false);
  const repetitions = (prior?.repetitions || 0) + 1;
  const streak = correct ? (prior?.correct_streak || 0) + 1 : 0;
  const nextReviewAt = scheduled.nextReviewAt.toISOString().replace("T"," ").slice(0,19);
  const status = scheduled.state === 2 ? "learned" : "learning";
  await env.DB.prepare(`INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,next_review_at,last_reviewed_at,fsrs_state_json,scheduler_version)
    VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP,?,?)
    ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET status=excluded.status,repetitions=excluded.repetitions,
    correct_streak=excluded.correct_streak,next_review_at=excluded.next_review_at,last_reviewed_at=CURRENT_TIMESTAMP,
    fsrs_state_json=excluded.fsrs_state_json,scheduler_version=excluded.scheduler_version`)
    .bind(user.id,session.vocabulary_id,status,repetitions,streak,nextReviewAt,scheduled.serialized,fsrsModelVersion).run();

  await env.DB.prepare("INSERT INTO user_hearts(user_id,hearts) VALUES(?,5) ON CONFLICT(user_id) DO NOTHING").bind(user.id).run();
  if (!correct) await env.DB.prepare("UPDATE user_hearts SET hearts=MAX(0,hearts-1),updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(user.id).run();

  await env.DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct,response_ms,hint_used) VALUES(?,?,?,?,NULL,0)")
    .bind(user.id,"telegram:"+sessionId,"word:"+session.vocabulary_id,correct?1:0).run();
  const cv = correct ? 1 : 0;
  await env.DB.prepare(`INSERT INTO user_skill_state(user_id,skill_key,strength,attempts,correct,updated_at)
    VALUES(?,?,?,1,?,CURRENT_TIMESTAMP)
    ON CONFLICT(user_id,skill_key) DO UPDATE SET strength=(user_skill_state.correct+?+1.0)/(user_skill_state.attempts+3.0),
    attempts=user_skill_state.attempts+1,correct=user_skill_state.correct+?,updated_at=CURRENT_TIMESTAMP`)
    .bind(user.id,"word:"+session.vocabulary_id,(1+cv)/3,cv,cv,cv).run();

  const wasNew = !prior || prior.status === "new";
  if (correct) {
    await env.DB.prepare("INSERT INTO user_activity(user_id,activity_type,xp_delta,metadata_json) VALUES(?,'telegram_word_review',?,?)")
      .bind(user.id,wasNew?5:2,JSON.stringify({vocabulary_id:session.vocabulary_id,session_id:sessionId})).run();
    await env.DB.prepare("INSERT OR IGNORE INTO daily_word_log(user_id,assignment_date,vocabulary_id) VALUES(?,date('now'),?)")
      .bind(user.id,session.vocabulary_id).run();
    await env.DB.prepare("UPDATE daily_assignments SET words_completed=MIN(words_target,(SELECT COUNT(*) FROM daily_word_log WHERE user_id=? AND assignment_date=date('now'))) WHERE user_id=? AND assignment_date=date('now')")
      .bind(user.id,user.id).run();
    await env.DB.prepare(`INSERT INTO user_streaks(user_id,current_streak,longest_streak,last_activity_date)
      VALUES(?,1,1,date('now')) ON CONFLICT(user_id) DO UPDATE SET
      current_streak=CASE WHEN user_streaks.last_activity_date=date('now') THEN user_streaks.current_streak
      WHEN user_streaks.last_activity_date=date('now','-1 day') THEN user_streaks.current_streak+1 ELSE 1 END,
      longest_streak=MAX(user_streaks.longest_streak,CASE WHEN user_streaks.last_activity_date=date('now') THEN user_streaks.current_streak
      WHEN user_streaks.last_activity_date=date('now','-1 day') THEN user_streaks.current_streak+1 ELSE 1 END),
      last_activity_date=date('now')`).bind(user.id).run();
  }

  const correctWord = await env.DB.prepare("SELECT word FROM vocabulary WHERE id=?").bind(session.vocabulary_id).first();
  const feedback = correct
    ? `✅ <b>Верно!</b> ${escapeHtml(correctWord?.word)} — ${escapeHtml(session.expected_answer)}\n+${wasNew?5:2} XP. Следующее повторение запланировано.`
    : `❌ <b>Пока не получилось.</b> Правильный ответ: ${escapeHtml(session.expected_answer)}.\nСлово вернётся раньше — попробуем ещё раз.`;
  await telegram("editMessageText",env.TELEGRAM_BOT_TOKEN,{
    chat_id:callback.message.chat.id,message_id:callback.message.message_id,
    text:feedback,parse_mode:"HTML",
    reply_markup:{inline_keyboard:[[{text:"Следующее слово →",callback_data:"lrnext"}]]}
  });
  return true;
}
