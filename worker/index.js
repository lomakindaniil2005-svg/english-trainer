import { startVoiceSession, processVoiceReply, transcribeWithCloudflare, compareSpeechText, sendLessonAudioSample } from "./voice.js";
import { awardXp } from "./xp.js";
import { buildChoiceOptions, buildVocabularyPracticePlan, buildDialogueRetryResponse, buildLessonAnswerResponse } from "./session.js";
import { assessDialogueAnswer, normalizeDialogueAnswer } from "./dialogue-evaluator.js";
import { rankAdaptiveItems, prepareLearningAttemptStatements, prepareIrtLiteStatements } from "./learning.js";
import { COURSE_LEVELS, normalizeCourseLevel, courseLevelIndex, inferPlacementLevel } from "./curriculum.js";
import { STATIC_FILES } from "./static-files.js";

if (typeof STATIC_FILES["/app.js"] === "string") {
  const appJs = STATIC_FILES["/app.js"];
  const originalLoad = "async function load() {\n  if (!initData) { $(\"status\").textContent = \"Открой приложение через Telegram-бота.\"; return; }\n  const response = await fetch(\"/api/bootstrap\", { headers });\n  if (!response.ok) { $(\"status\").textContent = \"Не удалось загрузить профиль.\"; return; }\n  const data = await response.json();\n  $(\"welcome-name\").textContent = \"Привет, \" + (data.user.display_name || \"друг\") + \"!\";\n  $(\"goal\").textContent = `${data.user.daily_word_goal} слов`;\n  $(\"learned\").textContent = data.stats.learned;\n  $(\"xp\").textContent = data.stats.xp;\n  $(\"due\").textContent = data.stats.due;\n  $(\"streak\").textContent = data.stats.streak || 0;\n  const dailyDone=data.daily?.completed||0, dailyTarget=data.daily?.target||data.user.daily_word_goal;\n  $(\"percent\").textContent=Math.min(100,Math.round(dailyDone/Math.max(1,dailyTarget)*100))+\"%\";\n  $(\"status\").textContent=\"Сегодня \"+dailyDone+\" из \"+dailyTarget+\" слов. Продолжай в своём темпе.\";\n  setGoal(data.user.daily_word_goal);\n  $(\"reminder-time\").value=data.user.reminder_time||\"09:00\";\n  $(\"reminders-enabled\").checked=Number(data.user.reminder_enabled)!==0;\n  const board = await fetch(\"/api/leaderboard\", { headers });\n  if (board.ok) {\n    const result = await board.json();\n    $(\"leaderboard\").innerHTML = result.leaderboard.length ? result.leaderboard.map((row,i)=>`<p>${i+1}. ${escapeHtml(row.display_name)} — ${row.xp} XP</p>`).join(\"\") : \"Пока нет участников\";\n  }\n  $(\"start-placement\").onclick=()=>startPlacement(headers);\n  $(\"knowledge-search\").onclick=searchKnowledge;\n  $(\"knowledge-query\").addEventListener(\"keydown\",e=>{if(e.key===\"Enter\")searchKnowledge();});\n  const pathResponse = await fetch(\"/api/path\", { headers });\n  if(pathResponse.ok){\n    const pd=await pathResponse.json();\n    const firstUnlocked=(pd.sections||[]).flatMap(x=>x.steps||[]).find(x=>x.unlocked&&!x.completed);\n    $(\"start-study\").onclick=()=>{if(firstUnlocked)startPathLesson(Number(firstUnlocked.id),headers);else document.querySelector(\"#path-section\").scrollIntoView({behavior:\"smooth\"});};\n    $(\"hearts\").textContent=\"❤️ \"+pd.hearts;\n    $(\"review-refresh\").innerHTML=pd.review?.lesson_id?\"<button id=daily-refresh class=answer-button>🔁 Daily Refresh · \"+pd.review.due_count+\" слов к повторению</button>\":\"\";\n    if(pd.review?.lesson_id)$(\"daily-refresh\").onclick=()=>startPathLesson(Number(pd.review.lesson_id),headers);\n    $(\"path\").innerHTML=(pd.sections||[]).map(section=>\"<h3>\"+escapeHtml(section.title)+\" · \"+escapeHtml(section.level)+\"</h3>\"+section.steps.map(step=>\"<div class='path-unit \"+(step.unlocked?\"\":\"locked\")+\"'><b>\"+(step.completed?\"🏆\":step.unlocked?\"⭐\":\"🔒\")+\" \"+step.unit_number+\". \"+escapeHtml(step.title)+\"</b><p>\"+step.learned+\"/\"+step.word_count+\" слов · \"+(step.activities||[]).map(x=>escapeHtml(x.title)).join(\" · \")+\"</p><button class='path-start' data-start='\"+step.id+\"' \"+(step.unlocked?\"\":\"disabled\")+\">Начать урок</button><button class='path-start legendary-start' data-legendary='\"+step.id+\"' \"+(step.completed?\"\":\"disabled\")+\">🏆 Легендарный · 40 XP</button></div>\").join(\"\")).join(\"\");\n    document.querySelectorAll(\"[data-start]\").forEach(b=>b.addEventListener(\"click\",()=>startPathLesson(Number(b.dataset.start),headers)));\n    document.querySelectorAll(\"[data-legendary]\").forEach(b=>b.addEventListener(\"click\",()=>startPathLesson(Number(b.dataset.legendary),headers,\"legendary\")));\n  }\n  const knowledge = await fetch(\"/api/knowledge\", { headers });\n  if (knowledge.ok) {\n    const k = await knowledge.json();\n    $(\"units\").innerHTML = k.units.map(u=>`<p><b>${u.unit_number}. ${escapeHtml(u.title)}</b><br><small>${escapeHtml(u.focus)}</small></p>`).join(\"\");\n    $(\"grammar\").innerHTML = k.grammar.map(g=>`<details><summary>${escapeHtml(g.title)} <small>${escapeHtml(g.level)}</small></summary><p>${escapeHtml(g.explanation)}</p></details>`).join(\"\");\n    $(\"lesson-picker\").innerHTML = k.units.map(u=>`<button data-unit=\"${u.unit_number}\">${u.unit_number}. ${escapeHtml(u.title)}</button>`).join(\" \");\n    document.querySelectorAll(\"[data-unit]\").forEach(b=>b.addEventListener(\"click\",()=>loadLesson(Number(b.dataset.unit),headers)));\n    $(\"modules\").innerHTML = k.modules.map(m=>`<p><b>${escapeHtml(m.book_key)} · ${m.module_number}. ${escapeHtml(m.title)}</b><br><small>${escapeHtml(m.focus)}</small></p>`).join(\"\");\n    $(\"sources\").innerHTML = \"<hr><b>Источники</b>\" + k.sources.map(x=>`<p>${escapeHtml(x.title)} — ${escapeHtml(x.status)} (${x.item_count})</p>`).join(\"\");\n    $(\"lesson-picker\").innerHTML = k.units.map(u=>`<button data-unit=\"${u.unit_number}\">${u.unit_number}</button>`).join(\" \");\n    document.querySelectorAll(\"[data-unit]\").forEach(b=>b.addEventListener(\"click\",()=>loadLesson(Number(b.dataset.unit),headers)));\n    if(k.units.length) await loadLesson(k.units[0].unit_number,headers);\n  }\n}";
  const replacementLoad = "function getStepStatus(step, targetId) {\n  if (step === \"profile\") return $(\"status\");\n  const statusId = \"step-status-\" + step;\n  let status = document.getElementById(statusId);\n  if (!status) {\n    const target = $(targetId);\n    if (!target || !target.parentNode) return null;\n    status = document.createElement(\"div\");\n    status.id = statusId;\n    status.className = \"muted\";\n    status.setAttribute(\"role\", \"status\");\n    target.parentNode.insertBefore(status, target);\n  }\n  return status;\n}\nfunction showStepError(step, endpoint, error, targetId, retry) {\n  const status = getStepStatus(step, targetId);\n  if (!status) return;\n  let detail;\n  if (error && error.status) {\n    detail = \"HTTP \" + error.status + (error.reason ? \" · reason: \" + error.reason : \"\") + (error.message ? \" · \" + error.message : \"\");\n  } else if (error && error.kind === \"network\") {\n    detail = error.name + \": \" + error.message;\n  } else {\n    detail = \"JS \" + (error?.name || \"Error\") + \": \" + (error?.message || String(error));\n  }\n  status.textContent = \"Ошибка · шаг \" + step + \" · \" + endpoint + \" · \" + detail;\n  let button = status.querySelector(\"button\");\n  if (!button) {\n    button = document.createElement(\"button\");\n    button.type = \"button\";\n    button.className = \"answer-button\";\n    button.textContent = \"Повторить\";\n    status.appendChild(button);\n  }\n  button.hidden = false;\n  button.onclick = () => {\n    button.hidden = true;\n    status.textContent = \"Повторяем · \" + step + \"…\";\n    retry();\n  };\n}\nasync function fetchStepJson(endpoint) {\n  const controller = new AbortController();\n  const timeoutId = setTimeout(() => controller.abort(), 12000);\n  let response;\n  try {\n    response = await fetch(endpoint, { headers, signal: controller.signal });\n  } catch (cause) {\n    const error = new Error(cause?.message || \"Request failed\");\n    error.name = cause?.name === \"AbortError\" ? \"TimeoutError\" : \"NetworkError\";\n    error.kind = \"network\";\n    throw error;\n  } finally {\n    clearTimeout(timeoutId);\n  }\n  if (!response.ok) {\n    const payload = await response.clone().json().catch(() => ({}));\n    const error = new Error(payload.error || response.statusText || \"HTTP request failed\");\n    error.name = \"HttpError\";\n    error.status = response.status;\n    error.reason = payload.reason || \"\";\n    error.kind = \"http\";\n    throw error;\n  }\n  return response.json();\n}\nasync function runSection(step, endpoint, targetId, render) {\n  const status = getStepStatus(step, targetId);\n  if (status) status.textContent = \"Загружаем · \" + step + \"…\";\n  try {\n    const data = await fetchStepJson(endpoint);\n    await render(data);\n    const current = getStepStatus(step, targetId);\n    if (current) {\n      current.textContent = \"Загружено\";\n      const button = current.querySelector(\"button\");\n      if (button) button.remove();\n    }\n  } catch (error) {\n    showStepError(step, endpoint, error, targetId, () => runSection(step, endpoint, targetId, render));\n  }\n}\nasync function startCourseActivity(lessonId, type, level, headers) {\n  if (type === \"dialogue\") {\n    const response = await fetch(\"/api/dialogues\", { headers });\n    const data = await response.json();\n    if (!response.ok) throw new Error(data.error || \"Не удалось загрузить диалоги.\");\n    const scenario = (data.scenarios || []).find(item => item.cefr_level === level);\n    if (!scenario) {\n      $(\"dialogue-section\").scrollIntoView({ behavior: \"smooth\" });\n      $(\"dialogue-list\").textContent = \"Для уровня \" + level + \" пока нет отдельного сценария.\";\n      return;\n    }\n    await startDialogue(scenario.scenario_key, headers);\n    $(\"dialogue-section\").scrollIntoView({ behavior: \"smooth\" });\n    return;\n  }\n  await startPathLesson(lessonId, headers, type);\n}\n\nasync function load() {\n  if (!initData) {\n    $(\"status\").textContent = \"Открой приложение через Telegram-бота.\";\n    return;\n  }\n  try {\n    const data = await fetchStepJson(\"/api/bootstrap\");\n    $(\"welcome-name\").textContent = \"Привет, \" + (data.user.display_name || \"друг\") + \"!\";\n    $(\"goal\").textContent = data.user.daily_word_goal + \" слов\";\n    $(\"learned\").textContent = data.stats.learned;\n    $(\"xp\").textContent = data.stats.xp;\n    $(\"due\").textContent = data.stats.due;\n    $(\"streak\").textContent = data.stats.streak || 0;\n    const dailyDone = data.daily?.completed || 0;\n    const dailyTarget = data.daily?.target || data.user.daily_word_goal;\n    $(\"percent\").textContent = Math.min(100, Math.round(dailyDone / Math.max(1, dailyTarget) * 100)) + \"%\";\n    $(\"status\").textContent = \"Сегодня \" + dailyDone + \" из \" + dailyTarget + \" слов. Продолжай в своём темпе.\";\n    setGoal(data.user.daily_word_goal);\n    $(\"reminder-time\").value = data.user.reminder_time || \"09:00\";\n    $(\"reminders-enabled\").checked = Number(data.user.reminder_enabled) !== 0;\n  } catch (error) {\n    showStepError(\"profile\", \"/api/bootstrap\", error, \"status\", () => load());\n    return;\n  }\n  const placementButton = $(\"start-placement\");\n  if (placementButton) placementButton.onclick = () => startPlacement(headers);\n  void runSection(\"leaderboard\", \"/api/leaderboard\", \"leaderboard\", result => {\n    const rows = Array.isArray(result.leaderboard) ? result.leaderboard : [];\n    $(\"leaderboard\").innerHTML = rows.length\n      ? rows.map((row, i) => \"<p>\" + (i + 1) + \". \" + escapeHtml(row.display_name || \"\") + \" — \" + Number(row.xp || 0) + \" XP</p>\").join(\"\")\n      : \"Пока нет участников\";\n  });\n  void runSection(\"path\", \"/api/path\", \"path\", pd => {\n    const sections = Array.isArray(pd.sections) ? pd.sections : [];\n    const steps = sections.flatMap(section => Array.isArray(section.steps) ? section.steps : []);\n    const firstUnlocked = steps.find(step => step.unlocked && !step.completed);\n    const startStudy = $(\"start-study\");\n    if (startStudy) startStudy.onclick = () => {\n      if (firstUnlocked) startPathLesson(Number(firstUnlocked.id), headers);\n      else document.querySelector(\"#path-section\")?.scrollIntoView({ behavior: \"smooth\" });\n    };\n    const hearts = $(\"hearts\");\n    if (hearts) hearts.textContent = \"❤️ \" + (pd.hearts ?? 5);\n    const review = $(\"review-refresh\");\n    if (review) {\n      review.innerHTML = pd.review?.lesson_id\n        ? \"<button id=daily-refresh class=answer-button>🔁 Daily Refresh · \" + (pd.review.due_count || 0) + \" слов к повторению</button>\"\n        : \"<p class=muted>Пока нечего повторять. После уроков здесь появятся слова для закрепления.</p>\";\n      const refresh = $(\"daily-refresh\");\n      if (refresh) refresh.onclick = () => startPathLesson(Number(pd.review.lesson_id), headers, \"review\");\n    }\n    $(\"path\").innerHTML = sections.map(section =>\n      \"<h3>\" + escapeHtml(section.title || \"\") + \" · \" + escapeHtml(section.level || \"\") + \"</h3>\" +\n      (Array.isArray(section.steps) ? section.steps : []).map(step => {\n        const extraActivities = (Array.isArray(step.activities) ? step.activities : [])\n          .filter(activity => activity.step_type !== \"core\")\n          .map(activity => \"<button class='activity-start path-start' data-activity='\" + escapeHtml(activity.step_type) +\n            \"' data-lesson='\" + step.id + \"' data-level='\" + escapeHtml(step.level || section.level) +\n            \"' \" + (!step.unlocked || (activity.step_type === \"legendary\" && !step.completed) ? \"disabled\" : \"\") + \">\" + escapeHtml(activity.title || activity.step_type) + \"</button>\")\n          .join(\"\");\n        return \"<div class='path-unit \" + (step.unlocked ? \"\" : \"locked\") + \"'><b>\" +\n          (step.completed ? \"🏆\" : step.unlocked ? \"⭐\" : \"🔒\") + \" \" + step.unit_number + \". \" +\n          escapeHtml(step.title || \"\") + \"</b><p>\" + (step.learned || 0) + \"/\" + (step.word_count || 0) +\n          \" слов · \" + (step.activities || []).length + \" учебных шагов</p>\" +\n          \"<button class='path-start' data-start='\" + step.id + \"' \" + (step.unlocked ? \"\" : \"disabled\") +\n          \">Начать урок</button><details class='activity-list'><summary>Другие шаги · \" +\n          (step.activities || []).length + \"</summary><div class='activity-actions'>\" + extraActivities +\n          \"</div></details></div>\";\n      }).join(\"\")\n    ).join(\"\");\n    document.querySelectorAll(\"[data-start]\").forEach(button => button.addEventListener(\"click\", () => startPathLesson(Number(button.dataset.start), headers)));\n    document.querySelectorAll(\"[data-activity]\").forEach(button => button.addEventListener(\"click\", () =>\n      startCourseActivity(Number(button.dataset.lesson), button.dataset.activity, button.dataset.level, headers)));\n  });\n\n}";
  const replacementCatch = "load().catch(error => showStepError(\"profile\", \"/api/bootstrap\", error, \"status\", () => load()));";
  if (appJs.includes(originalLoad) && appJs.includes(originalCatch)) {
    STATIC_FILES["/app.js"] = appJs
      .replace(originalLoad, replacementLoad)
      .replace(originalCatch, replacementCatch);
  }
}

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET,POST,OPTIONS" }
});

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

async function validateInitData(initData, botToken) {
  if (!botToken) return { ok: false, reason: "no_token" };
  if (typeof initData !== "string" || !initData) {
    return { ok: false, reason: "empty_init_data" };
  }
  if (/\s/.test(initData) || !initData.includes("=")) {
    return { ok: false, reason: "bad_format" };
  }

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return { ok: false, reason: "no_hash" };
  if (!/^[a-f0-9]{64}$/i.test(hash)) {
    return { ok: false, reason: "bad_format" };
  }

  const authDateRaw = params.get("auth_date");
  if (!/^\d+$/.test(authDateRaw || "")) {
    return { ok: false, reason: "bad_format" };
  }

  const encoder = new TextEncoder();
  const webAppDataKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode("WebAppData"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const secret = await crypto.subtle.sign(
    "HMAC",
    webAppDataKey,
    encoder.encode(botToken)
  );

  // Telegram bot-token validation excludes only hash; signature stays in the check string.
  params.delete("hash");
  const checkString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");

  const key = await crypto.subtle.importKey(
    "raw",
    secret,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(checkString))
  );
  const hex = [...signature]
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");

  if (hex !== hash.toLowerCase()) {
    return { ok: false, reason: "bad_signature" };
  }

  const authDate = Number(authDateRaw);
  const now = Math.floor(Date.now() / 1000);
  if (authDate > now) return { ok: false, reason: "future_date" };
  if (now - authDate > 86400) return { ok: false, reason: "expired" };

  try {
    const user = JSON.parse(params.get("user") || "null");
    if (!user || !user.id) return { ok: false, reason: "bad_format" };
    return { ok: true, user };
  } catch {
    return { ok: false, reason: "bad_format" };
  }
}
function getUserLocalDate(user, defaultTimezone) {
  const timezone = user.timezone || defaultTimezone;
  if (!timezone) throw new Error("DEFAULT_TIMEZONE is not configured");
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const part = key => parts.find(x => x.type === key)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

async function syncDailyAssignmentTarget(db, user, goal, defaultTimezone) {
  const date = getUserLocalDate(user, defaultTimezone);
  await db.prepare(`
    INSERT OR IGNORE INTO daily_assignments
      (user_id, assignment_date, words_target, words_completed)
    VALUES (?, ?, ?, 0)
  `).bind(user.id, date, goal).run();
  await db.prepare(`
    UPDATE daily_assignments
    SET words_target = ?
    WHERE user_id = ? AND assignment_date = ?
  `).bind(goal, user.id, date).run();
}

async function ensureUser(db, tgUser, goal = 10) {
  const id = String(tgUser.id);
  await db.prepare(`INSERT INTO users (id, telegram_id, username, display_name, daily_word_goal)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(telegram_id) DO UPDATE SET username=excluded.username, display_name=excluded.display_name, updated_at=CURRENT_TIMESTAMP`)
    .bind(id, id, tgUser.username || null, [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ") || tgUser.username || "Learner", goal).run();
  return db.prepare("SELECT * FROM users WHERE telegram_id = ?").bind(id).first();
}

async function sendMessage(env, chatId, text, replyMarkup) {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  const payload = { chat_id: chatId, text, parse_mode: "HTML" };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  await telegram("sendMessage", env.TELEGRAM_BOT_TOKEN, payload);
}


function escapeTelegramHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function createTelegramInitData(user, botToken) {
  const tgUser = {
    id: Number(user.telegram_id),
    first_name: user.display_name || "Learner",
    ...(user.username ? { username: user.username } : {})
  };
  if (!Number.isSafeInteger(tgUser.id) || tgUser.id < 1) throw new Error("Invalid Telegram user id");
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify(tgUser)
  });
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey("raw", encoder.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", baseKey, encoder.encode(botToken));
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const checkString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + "=" + v).join("\n");
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(checkString)));
  params.set("hash", [...signature].map(byte => byte.toString(16).padStart(2, "0")).join(""));
  return params.toString();
}

async function callTelegramLearningApi(env, user, pathname, body) {
  const initData = await createTelegramInitData(user, env.TELEGRAM_BOT_TOKEN);
  const response = await api(new Request("https://internal.local" + pathname, {
    method: "POST",
    headers: { authorization: initData, "content-type": "application/json" },
    body: JSON.stringify(body || {})
  }), env);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Не удалось выполнить действие урока.");
  return payload;
}

async function sendTelegramLessonIntro(env, chatId, lessonId) {
  const row = await env.DB.prepare(
    "SELECT title,learning_goal,intro,sections_json,examples_json,common_errors_json,takeaway FROM lesson_theory WHERE lesson_id=?"
  ).bind(lessonId).first();
  if (!row) {
    const lesson = await env.DB.prepare("SELECT title,description FROM lessons WHERE id=?").bind(lessonId).first();
    if (!lesson) return false;
    const rules = await env.DB.prepare("SELECT gt.title,gt.explanation FROM lesson_grammar_topics lgt JOIN grammar_topics gt ON gt.id=lgt.grammar_topic_id WHERE lgt.lesson_id=? ORDER BY lgt.sort_order LIMIT 2").bind(lessonId).all();
    const lines = ["📘 <b>" + escapeTelegramHtml(lesson.title) + "</b>", "🎯 Цель: изучить материал урока и применить его в упражнениях.", "", escapeTelegramHtml(lesson.description || "Сначала познакомься с материалом, затем закрепи его практикой.")];
    for (const rule of rules.results || []) lines.push("", "<b>" + escapeTelegramHtml(rule.title) + "</b>", escapeTelegramHtml(rule.explanation || ""));
    await sendMessage(env, chatId, lines.join("\n"));
    return true;
  }
  const lines = ["📘 <b>" + escapeTelegramHtml(row.title || "Тема урока") + "</b>"];
  if (row.learning_goal) lines.push("🎯 " + escapeTelegramHtml(row.learning_goal));
  if (row.intro) lines.push("", escapeTelegramHtml(row.intro));
  let sections = [];
  let examples = [];
  try { sections = JSON.parse(row.sections_json || "[]"); } catch {}
  try { examples = JSON.parse(row.examples_json || "[]"); } catch {}
  for (const section of sections.slice(0, 3)) {
    const title = section.title || section.heading;
    const body = section.explanation || section.text || section.content || section.body;
    if (title) lines.push("", "<b>" + escapeTelegramHtml(title) + "</b>");
    if (body) lines.push(escapeTelegramHtml(body));
  }
  for (const example of examples.slice(0, 2)) {
    if (example.en) lines.push("", "• <b>" + escapeTelegramHtml(example.en) + "</b>" +
      (example.ru ? " — " + escapeTelegramHtml(example.ru) : ""));
  }
  let errors = [];
  try { errors = JSON.parse(row.common_errors_json || "[]"); } catch {}
  for (const error of errors.slice(0, 2)) {
    if (error.wrong && error.right) lines.push("", "⚠️ " + escapeTelegramHtml(error.wrong) + " → " + escapeTelegramHtml(error.right));
    if (error.why) lines.push(escapeTelegramHtml(error.why));
  }
  if (row.takeaway) lines.push("", "💡 " + escapeTelegramHtml(row.takeaway));
  await sendMessage(env, chatId, lines.join("\n"));
  return true;
}

async function sendTelegramLessonQuestion(env, chatId, userId, sessionId) {
  const session = await env.DB.prepare("SELECT s.id,s.lesson_id,s.total_questions,l.title FROM lesson_sessions s JOIN lessons l ON l.id=s.lesson_id WHERE s.id=? AND s.user_id=? AND s.status='active'").bind(sessionId, userId).first();
  if (!session) return false;
  const item = await env.DB.prepare("SELECT i.id,i.position,i.exercise_type,i.prompt,i.options_json,i.expected_answer,i.vocabulary_id,i.grammar_question_id,v.translation AS vocabulary_translation,v.part_of_speech,v.level AS vocabulary_level FROM lesson_session_items i LEFT JOIN vocabulary v ON v.id=i.vocabulary_id WHERE i.session_id=? AND i.answered=0 ORDER BY i.position LIMIT 1").bind(sessionId).first();
  if (!item) return false;
  let options = [];
  try { options = JSON.parse(item.options_json || "[]"); } catch { options = []; }
  if (!Array.isArray(options) || options.length < 2) {
    let distractors = [];
    if (item.grammar_question_id) {
      const rows = await env.DB.prepare("SELECT correct_answer FROM lesson_grammar_questions WHERE id<>? ORDER BY RANDOM() LIMIT 12").bind(item.grammar_question_id).all();
      distractors = (rows.results || []).map(x => x.correct_answer);
    } else {
      const rows = await env.DB.prepare("SELECT word,translation FROM vocabulary WHERE id<>? AND part_of_speech=? AND level=? ORDER BY RANDOM() LIMIT 30").bind(item.vocabulary_id || 0, item.part_of_speech || "", item.vocabulary_level || "").all();
      distractors = (rows.results || []).map(x => item.exercise_type === "recognize" ? x.translation : x.word);
    }
    options = buildChoiceOptions(item.expected_answer, distractors, 4);
    await env.DB.prepare("UPDATE lesson_session_items SET options_json=? WHERE id=? AND answered=0").bind(JSON.stringify(options), item.id).run();
  }
  const header = "📚 <b>" + escapeTelegramHtml(session.title) + "</b>\nВопрос " + (item.position + 1) + " из " + session.total_questions + "\n\n";
  const markup = Array.isArray(options) && options.length
    ? { inline_keyboard: options.slice(0, 8).map((option, index) => [{ text: String(option).slice(0, 55), callback_data: "le:" + sessionId + ":" + (item.position + 1) + ":" + index }]) }
    : { force_reply: true, selective: true, input_field_placeholder: "Напиши ответ на вопрос" };
  const telegramPrompt = item.exercise_type === "listen"
    ? String(item.prompt || "")
    : item.prompt;
  if (item.exercise_type === "listen") {
    try {
      await sendLessonAudioSample(env, chatId, item.expected_answer);
    } catch (error) {
      console.error("Telegram lesson audio failed", String(error?.message || error));
      await sendMessage(env, chatId, "⚠️ Не удалось отправить аудио. Вопрос пока не показываю, чтобы не подменять аудирование угадыванием. Напиши /study, чтобы повторить отправку.");
      return true;
    }
  }
  await sendMessage(env, chatId, header + escapeTelegramHtml(telegramPrompt) + (Array.isArray(options) && options.length ? "" : "\n\n✍️ Ответь именно на это сообщение."), markup);
  return true;
}

async function finishOrContinueTelegramLesson(env, user, chatId, sessionId, feedback) {
  if (feedback) await sendMessage(env, chatId, feedback);
  const next = await env.DB.prepare("SELECT position FROM lesson_session_items WHERE session_id=? AND answered=0 ORDER BY position LIMIT 1").bind(sessionId).first();
  if (next) {
    await sendTelegramLessonQuestion(env, chatId, user.id, sessionId);
    return;
  }
  const completion = await callTelegramLearningApi(env, user, "/api/session/complete", { session_id: sessionId });
  if (completion.retry) {
    await sendMessage(env, chatId, "🔁 Остались ошибки. Повторим их — так материал закрепится.");
    await sendTelegramLessonQuestion(env, chatId, user.id, sessionId);
    return;
  }
  await sendMessage(env, chatId, "🏆 <b>Урок завершён!</b>\nРезультат: " + completion.score + "/" + completion.total + "\n⭐ Получено: " + completion.xp + " XP\n\nПродолжим? Напиши /study.");
}

async function answerTelegramLesson(env, user, chatId, sessionId, position, answer) {
  const result = await callTelegramLearningApi(env, user, "/api/session/answer", {
    session_id: sessionId,
    position,
    answer: String(answer || "").slice(0, 300)
  });
  const explanation = escapeTelegramHtml(result.translation || result.feedback || "Запомни этот ответ.");
  const example = result.example ? "\n\n📝 " + escapeTelegramHtml(result.example) : "";
  const feedback = result.correct
    ? "✅ <b>Верно!</b> " + explanation + example
    : "❌ <b>Пока неверно.</b> " + escapeTelegramHtml(result.feedback || "Попробуй ещё раз.");
  const heartStatus = "\n❤️ Сердец: " + Math.max(0, Math.min(5, Number(result.hearts ?? 5))) + "/5";
  await finishOrContinueTelegramLesson(env, user, chatId, sessionId, feedback + heartStatus);
}

async function submitTelegramLessonAnswer(env, user, chatId, sessionId, position, answer) {
  try {
    await answerTelegramLesson(env, user, chatId, sessionId, position, answer);
  } catch (error) {
    const message = String(error?.message || "");
    if (/already answered|Question unavailable|not active/i.test(message)) {
      await sendMessage(env, chatId, "Этот ответ уже обработан или вопрос закрыт. Напиши /study, чтобы синхронизировать урок.");
      return;
    }
    console.error("Telegram lesson answer failed", message);
    await sendMessage(env, chatId, "Не удалось подтвердить ответ с сервером. Напиши /study, чтобы проверить состояние урока перед повторной отправкой.");
  }
}

async function handleTelegramLessonCallback(env, callback, user) {
  const match = /^le:([a-f0-9-]{36}):(\d+):(\d+)$/.exec(String(callback.data || ""));
  if (!match) return false;
  const [, sessionId, positionRaw, optionRaw] = match;
  const position = Number(positionRaw), optionIndex = Number(optionRaw);
  const item = await env.DB.prepare("SELECT i.options_json FROM lesson_session_items i JOIN lesson_sessions s ON s.id=i.session_id WHERE i.session_id=? AND i.position=? AND i.answered=0 AND s.user_id=? AND s.status='active'").bind(sessionId, position - 1, user.id).first();
  if (!item) {
    await sendMessage(env, callback.message.chat.id, "Этот вопрос уже закрыт. Напиши /study, чтобы продолжить занятие.");
    return true;
  }
  let options = [];
  try { options = JSON.parse(item.options_json || "[]"); } catch { options = []; }
  if (!Array.isArray(options) || !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= options.length) {
    await sendMessage(env, callback.message.chat.id, "Вариант ответа больше недоступен. Напиши /study.");
    return true;
  }
  await submitTelegramLessonAnswer(env, user, callback.message.chat.id, sessionId, position, options[optionIndex]);
  return true;
}

async function handleTelegramLessonText(env, message, user, text) {
  if (!text || text.startsWith("/") || message.chat?.type !== "private") return false;
  const reply = message.reply_to_message;
  if (!reply?.from?.is_bot || typeof reply.text !== "string") return false;
  const session = await env.DB.prepare("SELECT id FROM lesson_sessions WHERE user_id=? AND status='active' ORDER BY rowid DESC LIMIT 1").bind(user.id).first();
  if (!session) return false;
  const item = await env.DB.prepare("SELECT position,prompt,exercise_type FROM lesson_session_items WHERE session_id=? AND answered=0 ORDER BY position LIMIT 1").bind(session.id).first();
  if (!item) return false;
  const expectedPrompt = item.exercise_type === "listen"
    ? String(item.prompt || "").replace(/^Прослушай слово и напиши его:\s*/i, "Напиши английское слово по переводу: ")
    : String(item.prompt || "");
  if (!expectedPrompt || !String(reply.text).includes(expectedPrompt)) return false;
  await submitTelegramLessonAnswer(env, user, message.chat.id, session.id, item.position + 1, text);
  return true;
}

async function handleWebhook(request, env) {
  if (env.TELEGRAM_WEBHOOK_SECRET && request.headers.get("x-telegram-bot-api-secret-token") !== env.TELEGRAM_WEBHOOK_SECRET) return json({ error: "Unauthorized" }, 401);
  const update = await request.json();
  const callback = update.callback_query;
  if (callback?.id) await telegram("answerCallbackQuery", env.TELEGRAM_BOT_TOKEN, { callback_query_id: callback.id });
  if (callback?.data && String(callback.data).startsWith("le:")) {
    const callbackUser = await ensureUser(env.DB, callback.from);
    await handleTelegramLessonCallback(env, callback, callbackUser);
    return json({ ok: true });
  }
  const callbackCommands = { study:"/study", progress:"/progress", voice:"/voice", goal:"/goal", goal5:"/goal 5", goal10:"/goal 10", goal15:"/goal 15", goal20:"/goal 20", leaderboard:"/leaderboard", help:"/help" };
  const keyboardCommands = {
    "📚 Учиться": "/study",
    "🎙️ Голос": "/voice",
    "📊 Прогресс": "/progress",
    "🎯 Цель": "/goal",
    "🏆 Рейтинг": "/leaderboard",
    "❓ Помощь": "/help"
  };
  const message = update.message || (callback ? { ...callback.message, from: callback.from, text: callbackCommands[callback.data] || "/help" } : null);
  if (!message?.from || !message.chat?.id) return json({ ok: true });
  let user;
  try {
    user = await ensureUser(env.DB, message.from);
  } catch (error) {
    console.error("Telegram user bootstrap failed", error?.message || error);
    const command = (message.text || "").trim();
    const fallback = command.startsWith("/start")
      ? "Привет! 👋 Lera English временно не может загрузить твой учебный профиль из-за ограничения базы данных.\n\nПопробуй ещё раз немного позже. Пока можешь пройти ознакомительный урок в приложении: https://english-trainer.lomakindaniil2005.workers.dev/?demo=1"
      : "Я получил сообщение, но сейчас база учебных данных временно недоступна. Прогресс и уроки пока не загружаются. Попробуй позже; ознакомительный режим доступен здесь: https://english-trainer.lomakindaniil2005.workers.dev/?demo=1";
    await sendMessage(env, message.chat.id, fallback);
    return json({ ok: true, degraded: true });
  }
  if (message.voice) {
    await processVoiceReply(env, message, user);
    return json({ ok: true });
  }
  const rawText = (message.text || "").trim();
  const text = keyboardCommands[rawText] || rawText;
  if (await handleTelegramLessonText(env, message, user, text)) return json({ ok: true });
  const configuredAppUrl = String(env.PUBLIC_APP_URL || "https://english-trainer.lomakindaniil2005.workers.dev/").trim();
  let appUrl = "https://english-trainer.lomakindaniil2005.workers.dev/";
  try {
    const parsedAppUrl = new URL(configuredAppUrl);
    if (parsedAppUrl.protocol === "https:") appUrl = parsedAppUrl.toString();
  } catch {
    console.warn("PUBLIC_APP_URL is invalid; using the canonical Mini App URL");
  }
  const appButton = { inline_keyboard: [[{ text: "🚀 Открыть Lera English", web_app: { url: appUrl } }]] };
  if (text.startsWith("/start")) {
    const keyboard = {
      keyboard: [
        [{ text: "🚀 Открыть приложение", web_app: { url: appUrl } }],
        [{ text: "📚 Учиться" }, { text: "🎙️ Голос" }],
        [{ text: "📊 Прогресс" }, { text: "🎯 Цель" }],
        [{ text: "🏆 Рейтинг" }, { text: "❓ Помощь" }]
      ],
      resize_keyboard: true,
      is_persistent: true,
      input_field_placeholder: "Открой приложение или выбери раздел"
    };
    await telegram("setMyCommands", env.TELEGRAM_BOT_TOKEN, { commands: [{command:"start",description:"Открыть главное меню"},{command:"study",description:"Продолжить обучение"},{command:"voice",description:"Голосовая практика"},{command:"goal",description:"Изменить дневную цель"},{command:"progress",description:"Посмотреть прогресс"},{command:"leaderboard",description:"Рейтинг участников"},{command:"help",description:"Помощь"}] });
    await telegram("setMyDescription", env.TELEGRAM_BOT_TOKEN, { description:"Lera English — твой личный тренажёр английского. Учись каждый день: слова, грамматика, произношение, тесты, уровни и соревнование с другими участниками. Выбери свою цель и двигайся к свободному английскому небольшими шагами." });
    await telegram("setMyShortDescription", env.TELEGRAM_BOT_TOKEN, { short_description:"Английский каждый день: слова, произношение, грамматика и личный прогресс." });
    await telegram("setChatMenuButton", env.TELEGRAM_BOT_TOKEN, { chat_id: message.chat.id, menu_button:{type:"web_app",text:"Открыть Lera English",web_app:{url:appUrl}} });
    await sendMessage(env, message.chat.id, `Привет, ${user.display_name}! 👋

Добро пожаловать в <b>Lera English</b> — твой личный тренажёр английского.

🎯 Твоя цель: <b>${user.daily_word_goal} слов в день</b>.
📚 Учись на коротких уроках и закрепляй слова повторением.
🎧 Слушай произношение и тренируй ответы голосом.
🏆 Зарабатывай XP, открывай уровни и соревнуйся с другими.

Начни с определения уровня или сразу открой свой учебный путь.

🚀 Нажми «Открыть приложение» под полем ввода или кнопку меню Telegram, чтобы перейти к полному учебному маршруту. Команды и быстрые действия останутся доступны здесь.`, keyboard);
    if (text.startsWith("/start voice")) await startVoiceSession(env, message.chat.id, user);
  } else if (text.startsWith("/voice")) {
    await startVoiceSession(env, message.chat.id, user);
  } else if (text.startsWith("/goal")) {
    const rawGoal = text.split(/\s+/)[1];
    const goal = Number(rawGoal);
    if (!rawGoal) {
      await sendMessage(env, message.chat.id, "Выбери, сколько новых слов учить каждый день:", {
        inline_keyboard: [[
          {text:"5 слов",callback_data:"goal5"},
          {text:"10 слов",callback_data:"goal10"},
          {text:"15 слов",callback_data:"goal15"},
          {text:"20 слов",callback_data:"goal20"}
        ]]
      });
    } else if (!Number.isInteger(goal) || goal < 3 || goal > 100) {
      await sendMessage(env, message.chat.id, "Укажи цель от 3 до 100 слов: /goal 10");
    } else {
      await env.DB.prepare("UPDATE users SET daily_word_goal = ?, updated_at=CURRENT_TIMESTAMP WHERE id = ?").bind(goal, user.id).run();
      await syncDailyAssignmentTarget(env.DB, user, goal, env.DEFAULT_TIMEZONE);
      await sendMessage(env, message.chat.id, `Готово! Новая цель — ${goal} слов в день. 🎯`);
    }
  } else if (text.startsWith("/progress")) {
    const row = await env.DB.prepare("SELECT COUNT(*) AS learned FROM user_word_progress WHERE user_id = ? AND status IN ('learned','learning')").bind(user.id).first();
    const xp = await env.DB.prepare("SELECT COALESCE(SUM(xp_delta),0) AS xp FROM user_activity WHERE user_id = ?").bind(user.id).first();
    const dailyDate = getUserLocalDate(user, env.DEFAULT_TIMEZONE);
    await env.DB.prepare("INSERT OR IGNORE INTO daily_assignments(user_id,assignment_date,words_target,words_completed) VALUES(?,?,?,0)").bind(user.id,dailyDate,user.daily_word_goal).run();
    const daily = await env.DB.prepare("SELECT words_completed,words_target FROM daily_assignments WHERE user_id=? AND assignment_date=?").bind(user.id,dailyDate).first();
    const streak = await env.DB.prepare("SELECT current_streak,longest_streak FROM user_streaks WHERE user_id=?").bind(user.id).first();
    await sendMessage(env, message.chat.id, `📚 Выучено слов: ${row?.learned || 0}\n⭐ Опыт: ${xp?.xp || 0}\n🎯 Сегодня: ${daily?.words_completed || 0}/${daily?.words_target || user.daily_word_goal} слов\n🔥 Серия: ${streak?.current_streak || 0} дн. (рекорд: ${streak?.longest_streak || 0})`, appButton);
  } else if (text.startsWith("/leaderboard")) {
    const rows = await env.DB.prepare(`SELECT u.display_name, COALESCE(SUM(a.xp_delta),0) AS xp
      FROM users u LEFT JOIN user_activity a ON a.user_id=u.id AND a.created_at >= datetime('now','-7 days')
      GROUP BY u.id ORDER BY xp DESC LIMIT 10`).all();
    const body = (rows.results || []).map((row,i) => `${i+1}. ${row.display_name} — ${row.xp} XP`).join("\n");
    await sendMessage(env, message.chat.id, "🏆 <b>Рейтинг за 7 дней</b>\n\n" + (body || "Пока нет результатов. Начни заниматься, чтобы попасть в рейтинг!"));
  } else if (text.startsWith("/lessons")) {
    await sendMessage(env, message.chat.id, "Курс теперь выстроен последовательно. В приложении открой вкладку «Курс», а в Telegram нажми «Учиться» для ежедневной практики.");
  } else if (text.startsWith("/grammar")) {
    await sendMessage(env, message.chat.id, "Грамматика больше не отдельный каталог: короткое правило и примеры появляются внутри соответствующего урока.");
  } else if (/^\/search(?:@\w+)?(?:\s|$)/i.test(text)) {
    await sendMessage(env, message.chat.id, "Поиск по библиотеке убран из ученического интерфейса. Нужные материалы встроены в последовательный курс.");
  } else if (text.startsWith("/study")) {
    const active = await env.DB.prepare("SELECT s.id FROM lesson_sessions s JOIN lessons l ON l.id=s.lesson_id WHERE s.user_id=? AND s.status='active' AND l.level<>'A1_LEGACY' AND l.title NOT LIKE 'Archived —%' ORDER BY s.rowid DESC LIMIT 1").bind(user.id).first();
    if (active) {
      await sendMessage(env, message.chat.id, "↩️ Продолжаем незавершённый урок.");
      const resumed = await sendTelegramLessonQuestion(env, message.chat.id, user.id, active.id);
      if (!resumed) await finishOrContinueTelegramLesson(env, user, message.chat.id, active.id);
    } else {
      const lesson = await getNextCourseLesson(env.DB, user);
      if (!lesson) {
        await sendMessage(env, message.chat.id, "🎉 Ты прошёл доступный курс! Повтори слова или проверь свой уровень.");
      } else {
        const session = await callTelegramLearningApi(env, user, "/api/session/start", { lesson_id: lesson.id, mode: "core" });
        await sendTelegramLessonIntro(env, message.chat.id, lesson.id);
        await sendMessage(env, message.chat.id, "🚀 Начинаем интерактивный урок. Сначала разберём материал, затем закрепим его упражнениями.");
        const started = await sendTelegramLessonQuestion(env, message.chat.id, user.id, session.session_id);
        if (!started) await sendMessage(env, message.chat.id, "В этом уроке пока нет доступных вопросов. Попробуй открыть курс в Mini App.");
      }
    }
  } else if (text.startsWith("/help")) {
    await sendMessage(env, message.chat.id, "<b>Lera English — обучение английскому</b>\n📚 Учиться — слова и уроки на сегодня\n🎙️ Голос — практика произношения\n📊 Прогресс — выученные слова и XP\n🎯 Цель — настройка ежедневной нагрузки\n🏆 Рейтинг — результаты за 7 дней\n\nГрамматика и новые слова изучаются внутри последовательного курса.", appButton);
  } else {
    await sendMessage(env, message.chat.id, "Не нашёл такую команду. Напиши /help — покажу возможности Lera English.");
  }
  return json({ ok: true });
}

async function getNextCourseLesson(db,user) {
  const requested=normalizeCourseLevel(user.current_level);
  const start=courseLevelIndex(requested);
  for(const level of COURSE_LEVELS.slice(start)){
    const lesson=await db.prepare(`SELECT l.id,l.level,l.unit_number,l.title
      FROM lessons l
      JOIN course_sections section ON section.cefr_level=l.level
      JOIN course_steps step ON step.section_id=section.id AND step.lesson_id=l.id AND step.step_type='core'
      WHERE l.level=?
        AND NOT EXISTS(SELECT 1 FROM lesson_tests t WHERE t.lesson_id=l.id AND t.user_id=? AND t.passed=1)
      GROUP BY l.id ORDER BY l.unit_number LIMIT 1`).bind(level,user.id).first();
    if(lesson)return lesson;
  }
  return null;
}

async function api(request, env) {
  const url = new URL(request.url);
  if (!env.TELEGRAM_BOT_TOKEN) {
    return json({ error: "Telegram bot token is not configured", reason: "no_token" }, 503);
  }

  const authHeader = request.headers.get("authorization");
  let initData;

  if (authHeader === null) {
    if (!url.searchParams.has("initData")) {
      return json({ error: "Authorization header missing", reason: "no_header" }, 401);
    }
    initData = url.searchParams.get("initData") || "";
  } else {
    const value = authHeader.trim();
    if (!value) {
      return json({ error: "Empty initData", reason: "empty_init_data" }, 401);
    }
    if (/^tma(?:\s|$)/i.test(value)) {
      initData = value.replace(/^tma\s*/i, "").trim();
    } else if (/\s/.test(value)) {
      return json({ error: "Invalid authorization format", reason: "bad_format" }, 400);
    } else {
      initData = value;
    }
  }

  if (!initData) {
    return json({ error: "Empty initData", reason: "empty_init_data" }, 401);
  }

  const auth = await validateInitData(initData, env.TELEGRAM_BOT_TOKEN);
  if (!auth.ok) {
    const status = auth.reason === "no_token" ? 503 :
      auth.reason === "bad_format" ? 400 : 401;
    return json({
      error: "Telegram authorization failed",
      reason: auth.reason
    }, status);
  }
  const tgUser = auth.user;
  const user = await ensureUser(env.DB, tgUser);
  if (request.method === "GET" && url.pathname === "/api/bootstrap") {
    const dailyDate = getUserLocalDate(user, env.DEFAULT_TIMEZONE);
    const progress = await env.DB.prepare("SELECT COUNT(*) AS learned FROM user_word_progress WHERE user_id = ? AND status IN ('learned','learning')").bind(user.id).first();
    const xp = await env.DB.prepare("SELECT COALESCE(SUM(xp_delta),0) AS xp FROM user_activity WHERE user_id = ?").bind(user.id).first();
    const due = await env.DB.prepare("SELECT COUNT(*) AS due FROM user_word_progress WHERE user_id = ? AND next_review_at <= datetime('now')").bind(user.id).first();
    await env.DB.prepare("INSERT OR IGNORE INTO daily_assignments(user_id,assignment_date,words_target,words_completed) VALUES(?,?,?,0)").bind(user.id,dailyDate,user.daily_word_goal).run();
    const daily = await env.DB.prepare("SELECT words_completed,words_target FROM daily_assignments WHERE user_id=? AND assignment_date=?").bind(user.id,dailyDate).first();
    await env.DB.prepare("INSERT OR IGNORE INTO user_hearts(user_id,hearts) VALUES(?,5)").bind(user.id).run();
    await env.DB.prepare("UPDATE user_hearts SET hearts=5,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND hearts=0 AND updated_at<=datetime('now','-24 hours')").bind(user.id).run();
    const hearts=await env.DB.prepare("SELECT hearts FROM user_hearts WHERE user_id=?").bind(user.id).first();
    const streak=await env.DB.prepare("SELECT current_streak,longest_streak FROM user_streaks WHERE user_id=?").bind(user.id).first();
    return json({ user, stats: { learned: progress?.learned || 0, xp: xp?.xp || 0, due: due?.due || 0, hearts:hearts?.hearts??5, streak:streak?.current_streak||0 }, daily:{completed:daily?.words_completed||0,target:daily?.words_target||user.daily_word_goal} });
  }
  if (request.method === "POST" && url.pathname === "/api/settings") {
    const body = await request.json();
    const goal = Number(body.daily_word_goal);
    if (!Number.isInteger(goal) || goal < 3 || goal > 100) return json({ error: "daily_word_goal must be between 3 and 100" }, 400);
    const enabled = body.reminder_enabled === false ? 0 : 1;
    const time = typeof body.reminder_time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(body.reminder_time) ? body.reminder_time : user.reminder_time;
    await env.DB.prepare("UPDATE users SET daily_word_goal=?, reminder_enabled=?, reminder_time=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(goal, enabled, time, user.id).run();
    await syncDailyAssignmentTarget(env.DB, user, goal, env.DEFAULT_TIMEZONE);
    return json({ ok: true });
  }
  if (request.method === "GET" && url.pathname === "/api/leaderboard") {
    const rows = await env.DB.prepare(`SELECT u.display_name, COALESCE(SUM(a.xp_delta),0) AS xp
      FROM users u LEFT JOIN user_activity a ON a.user_id=u.id AND a.created_at >= datetime('now','-7 days')
      GROUP BY u.id ORDER BY xp DESC LIMIT 50`).all();
    return json({ leaderboard: rows.results || [] });
  }
  if (request.method === "GET" && url.pathname === "/api/knowledge/search") {
    const query = (url.searchParams.get("q") || "").trim();
    if (query.length < 2) return json({ results: [] });
    const results = await searchKnowledge(env.DB, query, 20);
    return json({ results });
  }
  if (request.method === "GET" && url.pathname === "/api/knowledge") {
    const [units, grammar] = await Promise.all([
      env.DB.prepare("SELECT unit_number,title,focus,level FROM curriculum_units ORDER BY level,unit_number").all(),
      env.DB.prepare("SELECT id,title,level,explanation,examples_json,tags_json FROM grammar_topics ORDER BY id").all()
    ]);
    return json({ units: units.results || [], grammar: grammar.results || [] });
  }
  if (request.method === "GET" && url.pathname === "/api/lessons") {
    const rows = await env.DB.prepare(`SELECT l.id,l.level,l.unit_number,l.title,l.description,COUNT(lw.vocabulary_id) AS word_count
      FROM lessons l LEFT JOIN lesson_words lw ON lw.lesson_id=l.id GROUP BY l.id ORDER BY l.sort_order,l.unit_number`).all();
    return json({ lessons: rows.results || [] });
  }
  if (request.method === "GET" && url.pathname === "/api/lesson") {
    const unit = Number(url.searchParams.get("unit"));
    if (!Number.isInteger(unit) || unit < 1 || unit > 100) return json({ error: "Invalid unit" }, 400);
    const rows = await env.DB.prepare(`SELECT v.id,v.word,v.translation,v.transcription,v.part_of_speech,v.example_sentence,v.example_translation
      FROM lessons l JOIN lesson_words lw ON lw.lesson_id=l.id JOIN vocabulary v ON v.id=lw.vocabulary_id
      WHERE l.level='B1' AND l.unit_number=? ORDER BY lw.sort_order,v.word`).bind(unit).all();
    return json({ unit, words: rows.results || [] });
  }
  if (request.method === "GET" && url.pathname === "/api/daily-words") {
    const limit = Math.min(Number(user.daily_word_goal) || 10, 20);
    const lesson = await getNextCourseLesson(env.DB,user);
    if(!lesson)return json({words:[],target:limit,course_complete:true});
    const rows = await env.DB.prepare(`SELECT v.id,v.word,v.translation,v.transcription,v.example_sentence
      FROM lesson_words lw JOIN vocabulary v ON v.id=lw.vocabulary_id
      LEFT JOIN user_word_progress p ON p.vocabulary_id=v.id AND p.user_id=?
      WHERE lw.lesson_id=? AND (p.vocabulary_id IS NULL OR p.status='new')
      ORDER BY lw.sort_order,v.id LIMIT ?`).bind(user.id,lesson.id,limit).all();
    return json({words:rows.results||[],target:limit,lesson:{id:lesson.id,title:lesson.title,level:lesson.level,unit_number:lesson.unit_number}});
  }
  if(request.method==="GET"&&url.pathname==="/api/placement/start"){
    const questions=[];
    for(const level of COURSE_LEVELS){
      const vocabularyRows=await env.DB.prepare(
        "SELECT id,word,translation FROM vocabulary WHERE CASE WHEN level IN ('Intermediate','B1-B2') THEN 'B1' ELSE level END=? AND COALESCE(source,'') NOT LIKE 'Повторение%' ORDER BY RANDOM() LIMIT 3"
      ).bind(level).all();
      for(const word of vocabularyRows.results||[]){
        const distractors=await env.DB.prepare(
          "SELECT translation FROM vocabulary WHERE level=? AND translation<>? ORDER BY RANDOM() LIMIT 20"
        ).bind(level,word.translation).all();
        let options=buildChoiceOptions(word.translation,(distractors.results||[]).map(row=>row.translation),4);
        if(options.length<3){
          const extra=await env.DB.prepare(
            "SELECT translation FROM vocabulary WHERE level<>? AND translation<>? ORDER BY RANDOM() LIMIT 20"
          ).bind(level,word.translation).all();
          options=buildChoiceOptions(word.translation,[...(distractors.results||[]).map(row=>row.translation),...(extra.results||[]).map(row=>row.translation)],4);
        }
        questions.push({position:questions.length+1,level,kind:"vocabulary",prompt:"Выбери перевод слова: "+word.word,options,expected:word.translation,vocabulary_id:word.id});
      }
      const grammarRows=await env.DB.prepare(
        "SELECT gq.id,gq.prompt,gq.options_json,gq.correct_answer FROM lesson_grammar_questions gq JOIN grammar_topics gt ON gt.id=gq.grammar_topic_id WHERE CASE WHEN gt.level IN ('Intermediate','B1-B2') THEN 'B1' ELSE gt.level END=? ORDER BY RANDOM() LIMIT 2"
      ).bind(level).all();
      const grammarDistractors=(grammarRows.results||[]).map(row=>row.correct_answer);
      for(const grammar of grammarRows.results||[]){
        let existing=[];
        try{existing=JSON.parse(grammar.options_json||"[]");}catch{}
        const options=buildChoiceOptions(grammar.correct_answer,[...(Array.isArray(existing)?existing:[]),...grammarDistractors],4);
        questions.push({position:questions.length+1,level,kind:"grammar",prompt:grammar.prompt,options,expected:grammar.correct_answer,grammar_question_id:grammar.id});
      }
    }
    if(!questions.length)return json({error:"Пока недостаточно заданий для диагностики уровня."},503);
    const id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO placement_attempts(id,user_id,questions_json) VALUES(?,?,?)").bind(id,user.id,JSON.stringify(questions)).run();
    return json({attempt_id:id,questions:questions.map(({expected,vocabulary_id,grammar_question_id,...question})=>question)});
  }
  if(request.method==="POST"&&url.pathname==="/api/placement/complete"){
    const body=await request.json(),id=String(body.attempt_id||"");
    const attempt=await env.DB.prepare("SELECT * FROM placement_attempts WHERE id=? AND user_id=? AND completed_at IS NULL").bind(id,user.id).first();
    if(!attempt)return json({error:"Placement attempt not found"},404);
    const questions=JSON.parse(attempt.questions_json),answers=Array.isArray(body.answers)?body.answers:[];
    const normalize=value=>String(value||"").toLowerCase().trim().replace(/[.,!?;:'"“”]/g,"").replace(/\s+/g," ");
    const score=Object.fromEntries(COURSE_LEVELS.map(level=>[level,{
      correct:0,total:0,
      vocabulary:{correct:0,total:0},
      grammar:{correct:0,total:0}
    }]));
    for(const question of questions){
      const level=normalizeCourseLevel(question.level);
      if(!score[level])continue;
      const dimension=question.kind==="grammar"?"grammar":"vocabulary";
      score[level][dimension].total++;
      score[level].total++;
      const submitted=answers.find(answer=>Number(answer.position)===question.position);
      if(submitted&&normalize(submitted.answer)===normalize(question.expected)){
        score[level][dimension].correct++;
        score[level].correct++;
      }
    }
    const level=inferPlacementLevel(score);
    await env.DB.prepare("UPDATE users SET current_level=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(level,user.id).run();
    await env.DB.prepare("UPDATE placement_attempts SET result_json=?,completed_at=CURRENT_TIMESTAMP WHERE id=?").bind(JSON.stringify({level,score}),id).run();
    return json({ok:true,level,score,message:"Предварительный уровень оценён по словарю и грамматике. Чтение, аудирование и устная речь будут уточняться по мере занятий."});
  }
  if (request.method === "GET" && url.pathname === "/api/path") {
    const startOrder=courseLevelIndex(normalizeCourseLevel(user.current_level));
    const levelOrder="CASE cefr_level WHEN 'PRE-A1' THEN 0 WHEN 'A1' THEN 1 WHEN 'A2' THEN 2 WHEN 'B1' THEN 3 WHEN 'B2' THEN 4 WHEN 'C1' THEN 5 WHEN 'C2' THEN 6 ELSE 99 END";
    const sectionRows=await env.DB.prepare("SELECT id,title,cefr_level,sort_order FROM course_sections WHERE cefr_level<>'ARCHIVE' AND "+levelOrder+">=? ORDER BY "+levelOrder+",sort_order,id").bind(startOrder).all();
    const sections=[];let previousSectionCompleted=true;
    for(const section of sectionRows.results||[]){
      const rows=await env.DB.prepare("SELECT l.id,l.level,l.unit_number,l.title,l.description,COUNT(DISTINCT lw.vocabulary_id) word_count,COUNT(DISTINCT lgt.grammar_topic_id) grammar_count,MIN(cs.sort_order) course_sort_order FROM course_steps cs JOIN lessons l ON l.id=cs.lesson_id LEFT JOIN lesson_words lw ON lw.lesson_id=l.id LEFT JOIN lesson_grammar_topics lgt ON lgt.lesson_id=l.id WHERE cs.section_id=? GROUP BY l.id ORDER BY course_sort_order,l.sort_order,l.unit_number").bind(section.id).all();
      if(!(rows.results||[]).length) continue;
      const steps=[];let previousLessonCompleted=previousSectionCompleted;
      for(const l of rows.results||[]){
        const done=await env.DB.prepare("SELECT COUNT(*) n FROM lesson_tests WHERE lesson_id=? AND user_id=? AND passed=1").bind(l.id,user.id).first();
        const learned=await env.DB.prepare("SELECT COUNT(DISTINCT lw.vocabulary_id) n FROM lesson_words lw JOIN user_word_progress p ON p.vocabulary_id=lw.vocabulary_id AND p.user_id=? AND p.status IN ('learned','learning') WHERE lw.lesson_id=?").bind(user.id,l.id).first();
        const types=await env.DB.prepare("SELECT id,step_type,title,sort_order FROM course_steps WHERE lesson_id=? ORDER BY sort_order").bind(l.id).all();
        const completed=(done?.n||0)>0;
        steps.push({id:l.id,level:l.level,unit_number:l.unit_number,title:l.title,word_count:l.word_count,grammar_count:l.grammar_count,learned:learned?.n||0,completed,unlocked:previousLessonCompleted,activities:types.results||[]});
        previousLessonCompleted=completed;
      }
      sections.push({level:section.cefr_level,title:section.title,steps});
      previousSectionCompleted=rows.results?.length>0&&(steps.every(x=>x.completed));
    }
    await env.DB.prepare("INSERT OR IGNORE INTO user_hearts(user_id,hearts) VALUES(?,5)").bind(user.id).run();
    await env.DB.prepare("UPDATE user_hearts SET hearts=5,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND hearts=0 AND updated_at<=datetime('now','-24 hours')").bind(user.id).run();
    const h=await env.DB.prepare("SELECT hearts FROM user_hearts WHERE user_id=?").bind(user.id).first();
    const streak=await env.DB.prepare("SELECT current_streak,longest_streak FROM user_streaks WHERE user_id=?").bind(user.id).first();
    const review=await env.DB.prepare("SELECT id FROM lessons WHERE level='Review' AND unit_number=1").first();
    const due=await env.DB.prepare("SELECT COUNT(*) n FROM user_word_progress WHERE user_id=? AND next_review_at<=datetime('now')").bind(user.id).first();
    const reviewTotal=await env.DB.prepare("SELECT COUNT(*) n FROM lesson_words WHERE lesson_id=?").bind(review?.id||0).first();
    return json({sections,hearts:h?.hearts??5,streak:streak||{current_streak:0,longest_streak:0},review:{lesson_id:review?.id,due_count:due?.n||0,total:reviewTotal?.n||0}});
  }
  if(request.method==="GET"&&url.pathname==="/api/dialogues"){
    const rows=await env.DB.prepare("SELECT s.scenario_key,s.cefr_level,s.title,s.title_ru,s.description,s.goal,COUNT(t.id) turn_count FROM dialogue_scenarios s JOIN dialogue_turns t ON t.scenario_key=s.scenario_key WHERE s.active=1 GROUP BY s.scenario_key ORDER BY s.sort_order").all();
    return json({scenarios:rows.results||[],current_level:user.current_level||"PRE-A1"});
  }
  if(request.method==="POST"&&url.pathname==="/api/dialogue/start"){
    const b=await request.json(),key=String(b.scenario_key||"").slice(0,80);
    const scenario=await env.DB.prepare("SELECT scenario_key,cefr_level,title,title_ru,description,goal FROM dialogue_scenarios WHERE scenario_key=? AND active=1").bind(key).first();
    if(!scenario)return json({error:"Conversation scenario not found"},404);
    const turns=await env.DB.prepare("SELECT id,turn_number,speaker,bot_message,task_ru,hint FROM dialogue_turns WHERE scenario_key=? ORDER BY turn_number").bind(key).all();
    if(!turns.results?.length)return json({error:"No dialogue turns available"},400);
    const sid=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO dialogue_sessions(id,user_id,scenario_key,total_turns) VALUES(?,?,?,?)").bind(sid,user.id,key,turns.results.length).run();
    return json({session_id:sid,scenario,turn:turns.results[0],position:1,total:turns.results.length});
  }
  if(request.method==="POST"&&url.pathname==="/api/dialogue/answer"){
    const b=await request.json(),sid=String(b.session_id||""),answer=String(b.answer||"").trim().slice(0,1000);
    if(!answer)return json({error:"Enter your reply first"},400);
    const session=await env.DB.prepare("SELECT ds.*,s.cefr_level FROM dialogue_sessions ds JOIN dialogue_scenarios s ON s.scenario_key=ds.scenario_key WHERE ds.id=? AND ds.user_id=? AND ds.status='active'").bind(sid,user.id).first();
    if(!session)return json({error:"Active conversation not found"},404);
    const turn=await env.DB.prepare("SELECT * FROM dialogue_turns WHERE scenario_key=? AND turn_number=?").bind(session.scenario_key,session.current_turn).first();
    if(!turn)return json({error:"Conversation is already complete"},409);
    const level=String(session.cefr_level||"").toUpperCase();
    let ok=false,semanticAssessment=null;
    if(["B1","B2","C1","C2"].includes(level)){
      semanticAssessment=await assessDialogueAnswer(env,{level,turn,answer});
      if(!semanticAssessment.available)return json({error:"Смысловая проверка временно недоступна. Ответ не потерян — попробуй отправить его ещё раз через минуту.",code:"DIALOGUE_ASSESSMENT_UNAVAILABLE"},503);
      ok=semanticAssessment.correct;
    }else{
      const accepted=[turn.expected_answer,...JSON.parse(turn.accepted_answers_json||"[]")];
      ok=accepted.some(x=>normalizeDialogueAnswer(x)===normalizeDialogueAnswer(answer));
    }
    const skillKey="conversation:"+session.scenario_key;
    const priorAttemptVersion=Number(session.attempt_version||0),attemptVersion=priorAttemptVersion+1,submissionToken=crypto.randomUUID();
    const nextTurn=ok?session.current_turn+1:session.current_turn;
    const guard="EXISTS (SELECT 1 FROM dialogue_sessions WHERE id=? AND user_id=? AND status='active' AND attempt_version=? AND last_submission_token=? AND current_turn=?)";
    const guardBindings=[sid,user.id,attemptVersion,submissionToken,nextTurn];
    const statements=[
      env.DB.prepare("UPDATE dialogue_sessions SET attempt_version=?,last_submission_token=?,current_turn=?,correct_answers=correct_answers+? WHERE id=? AND user_id=? AND status='active' AND current_turn=? AND attempt_version=?").bind(attemptVersion,submissionToken,nextTurn,ok?1:0,sid,user.id,session.current_turn,priorAttemptVersion),
      env.DB.prepare("INSERT INTO dialogue_attempts(session_id,turn_id,user_answer,is_correct) SELECT ?,?,?,? WHERE "+guard).bind(sid,turn.id,answer,ok?1:0,...guardBindings),
      env.DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct) SELECT ?,?,?,? WHERE "+guard).bind(user.id,"dialogue:"+sid+":"+attemptVersion,skillKey,ok?1:0,...guardBindings),
      ...await prepareIrtLiteStatements(env.DB,{userId:user.id,skillKey,isCorrect:ok,claimSessionId:sid,claimAttemptVersion:attemptVersion,claimSessionToken:submissionToken})
    ];
    const results=await env.DB.batch(statements);
    if(Number(results?.[0]?.meta?.changes??0)!==1)return json({error:"Ответ уже обрабатывается или вопрос изменился. Обнови диалог."},409);
    if(!ok){
      const retry=buildDialogueRetryResponse(turn,session.current_turn,session.total_turns);
      if(semanticAssessment){retry.feedback=semanticAssessment.feedback;retry.assessment=semanticAssessment.scores;}
      return json(retry);
    }
    const next=await env.DB.prepare("SELECT id,turn_number,speaker,bot_message,task_ru,hint FROM dialogue_turns WHERE scenario_key=? AND turn_number=?").bind(session.scenario_key,nextTurn).first();
    return json({correct:true,feedback:semanticAssessment?.feedback||turn.feedback,assessment:semanticAssessment?.scores||null,position:session.current_turn,total:session.total_turns,done:!next,next_turn:next||null});
  }
  if(request.method==="POST"&&url.pathname==="/api/dialogue/complete"){
    const b=await request.json(),sid=String(b.session_id||""),session=await env.DB.prepare("SELECT * FROM dialogue_sessions WHERE id=? AND user_id=?").bind(sid,user.id).first();
    if(!session)return json({error:"Conversation not found"},404);
    if(session.status==="completed")return json({ok:true,already_completed:true,xp:0});
    if(session.status!=="active"||session.current_turn<=session.total_turns)return json({error:"Complete every conversation turn first"},400);
    const completedAt=new Date().toISOString();
    const award=await awardXp(env,{awardKey:"conversation:"+sid,userId:user.id,activityType:"conversation_completed",xpDelta:10,metadata:{scenario_key:session.scenario_key,score:session.correct_answers,total:session.total_turns},source:"mini_app",createdAt:completedAt,before:[env.DB.prepare("UPDATE dialogue_sessions SET status='completed',completed_at=? WHERE id=? AND user_id=? AND status='active'").bind(completedAt,sid,user.id)],guardSql:"EXISTS (SELECT 1 FROM dialogue_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)",guardBindings:[sid,user.id,completedAt]});
    if(!award.awarded)return json({ok:true,already_completed:true,xp:0});
    return json({ok:true,xp:award.xp_awarded,score:session.correct_answers,total:session.total_turns});
  }
  if(request.method==="POST"&&url.pathname==="/api/session/start"){
    const b=await request.json(),lid=Number(b.lesson_id),mode=["core","legendary","review","listening","test"].includes(b.mode)?b.mode:"core",lesson=await env.DB.prepare("SELECT id,level,unit_number,title FROM lessons WHERE id=?").bind(lid).first();if(!lesson)return json({error:"Lesson not found"},404);
    await env.DB.prepare("INSERT OR IGNORE INTO user_hearts(user_id,hearts) VALUES(?,5)").bind(user.id).run();
    await env.DB.prepare("UPDATE user_hearts SET hearts=5,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND hearts=0 AND updated_at<=datetime('now','-24 hours')").bind(user.id).run();
    const heart=await env.DB.prepare("SELECT hearts FROM user_hearts WHERE user_id=?").bind(user.id).first();
    // Hearts are a game signal, never a gate: learners can always continue studying.
    const rows=await env.DB.prepare("SELECT v.id,v.word,v.translation,v.example_sentence,v.example_translation,v.part_of_speech,v.level,COALESCE(p.repetitions,0) repetitions,COALESCE(p.correct_streak,0) correct_streak,COALESCE(p.status,'new') progress_status,p.next_review_at,p.last_reviewed_at,CASE WHEN p.next_review_at IS NOT NULL AND p.next_review_at<=datetime('now') THEN 1 ELSE 0 END is_due,COALESCE(us.strength,0.5) skill_strength,COALESCE(sd.difficulty,0) difficulty FROM lesson_words lw JOIN vocabulary v ON v.id=lw.vocabulary_id LEFT JOIN user_word_progress p ON p.vocabulary_id=v.id AND p.user_id=? LEFT JOIN user_skill_state us ON us.user_id=? AND us.skill_key='word:'||v.id LEFT JOIN skill_difficulty sd ON sd.skill_key='word:'||v.id WHERE lw.lesson_id=? ORDER BY is_due DESC,COALESCE(p.repetitions,0),lw.sort_order,v.id").bind(user.id,user.id,lid).all();
    const rankedItems=rankAdaptiveItems(rows.results||[]);const dueVocabularyRows=(mode==="review"?rankedItems.filter(w=>Number(w.is_due)===1):rankedItems).slice(0,17);
    const distractorRows=(await env.DB.prepare("SELECT word,translation,part_of_speech,level FROM vocabulary WHERE id NOT IN (SELECT vocabulary_id FROM lesson_words WHERE lesson_id=?)").bind(lid).all()).results||[];
    const vocabularyQuestions=buildVocabularyPracticePlan(dueVocabularyRows,distractorRows,mode);
    const theoryRow=await env.DB.prepare("SELECT lesson_id,level,title,learning_goal,intro,sections_json,examples_json,common_errors_json,takeaway,content_version FROM lesson_theory WHERE lesson_id=?").bind(lid).first();
    const theory=theoryRow?{lesson_id:theoryRow.lesson_id,level:theoryRow.level,title:theoryRow.title,learning_goal:theoryRow.learning_goal,intro:theoryRow.intro,sections:JSON.parse(theoryRow.sections_json||"[]"),examples:JSON.parse(theoryRow.examples_json||"[]"),common_errors:JSON.parse(theoryRow.common_errors_json||"[]"),takeaway:theoryRow.takeaway,content_version:theoryRow.content_version}:null;
    const grammar=mode==="review"&&lesson.level==="Review"?await env.DB.prepare("SELECT DISTINCT gt.id,gt.title,gt.level,gt.explanation,gt.examples_json,NULL teaching_note FROM grammar_topics gt JOIN lesson_grammar_questions gq ON gq.grammar_topic_id=gt.id JOIN user_skill_memory m ON m.user_id=? AND m.skill_key='grammar:'||gt.id WHERE m.next_review_at<=datetime('now') ORDER BY gt.level,gt.title").bind(user.id).all():await env.DB.prepare("SELECT gt.id,gt.title,gt.level,gt.explanation,gt.examples_json,lgt.teaching_note FROM lesson_grammar_topics lgt JOIN grammar_topics gt ON gt.id=lgt.grammar_topic_id WHERE lgt.lesson_id=? ORDER BY lgt.sort_order,gt.id").bind(lid).all();
    const grammarRows=await env.DB.prepare("SELECT gq.id,gq.grammar_topic_id,gq.prompt,gq.options_json,gq.correct_answer,gq.explanation FROM lesson_grammar_questions gq LEFT JOIN user_skill_memory m ON m.user_id=? AND m.skill_key='grammar:'||gq.grammar_topic_id WHERE ((?='review' AND m.next_review_at<=datetime('now') AND (?='Review' OR gq.lesson_id=?)) OR (?<>'review' AND gq.lesson_id=?)) ORDER BY gq.sort_order LIMIT ?").bind(user.id,mode,lesson.level,lid,mode,lid,mode==="review"?10:mode==="core"||mode==="test"?1:0).all();
    if (!dueVocabularyRows.length && !(grammarRows.results || []).length) {
      return json({error:mode==="review"?"Пока нет слов или грамматических тем, которым пора повторение.":"В этом уроке пока нет доступных упражнений."},400);
    }
    const grammarVocabularyId=rows.results?.[0]?.id||(await env.DB.prepare("SELECT id FROM vocabulary ORDER BY id LIMIT 1").first())?.id;
    const grammarDistractorRows=(await env.DB.prepare("SELECT correct_answer FROM lesson_grammar_questions WHERE correct_answer IS NOT NULL ORDER BY RANDOM() LIMIT 40").all()).results||[];const grammarDistractors=[...(grammarRows.results||[]).map(g=>g.correct_answer),...grammarDistractorRows.map(g=>g.correct_answer)];const grammarQuestions=(grammarRows.results||[]).map(g=>({id:g.id,vocabulary_id:grammarVocabularyId,grammar_question_id:g.id,grammar_topic_id:g.grammar_topic_id,type:"grammar",prompt:g.prompt,answer:g.correct_answer,options:(()=>{let existing=[];try{existing=JSON.parse(g.options_json||"[]");}catch{}return Array.isArray(existing)&&existing.length>=2?existing:buildChoiceOptions(g.correct_answer,grammarDistractors.filter(x=>x!==g.correct_answer),4);})(),example:null}));
    const splitAt=mode==="test"?Math.min(7,vocabularyQuestions.length):Math.min(5,vocabularyQuestions.length);const qs=mode==="review"?[...vocabularyQuestions,...grammarQuestions]:mode==="core"||mode==="test"?[...vocabularyQuestions.slice(0,splitAt),...grammarQuestions,...vocabularyQuestions.slice(splitAt)]:vocabularyQuestions;
    const sid=crypto.randomUUID(),types=mode==="legendary"?["translate","cloze","listen"]:["recognize","word_bank","translate","cloze","listen"];
    await env.DB.prepare("INSERT INTO lesson_sessions(id,user_id,lesson_id,step_type,total_questions) VALUES(?,?,?,?,?)").bind(sid,user.id,lid,mode,qs.length).run();
    await env.DB.batch(qs.map((q,i)=>env.DB.prepare("INSERT INTO lesson_session_items(session_id,vocabulary_id,exercise_type,prompt,expected_answer,options_json,position,grammar_question_id) VALUES(?,?,?,?,?,?,?,?)").bind(sid,q.vocabulary_id||q.id,q.type,q.prompt,q.answer,q.options?JSON.stringify(q.options):null,i,q.grammar_question_id||null)));
    return json({session_id:sid,lesson,theory,grammar:grammar.results||[],questions:qs.map((q,i)=>({position:i+1,type:q.type,prompt:q.prompt,options:q.options,example:q.example,speak:q.type==="listen"?q.answer:undefined}))});
  }
  if(request.method==="POST"&&url.pathname==="/api/session/answer"){
    const b=await request.json(),sid=String(b.session_id||""),pos=Number(b.position),answer=String(b.answer||"").trim(),responseMs=Number.isFinite(Number(b.response_ms))?Math.max(0,Math.min(180000,Number(b.response_ms))):null,hintUsed=b.hint_used===true,s=await env.DB.prepare("SELECT * FROM lesson_sessions WHERE id=? AND user_id=?").bind(sid,user.id).first();
    if(!s)return json({error:"Session not found"},404);
    if(s.status!=="active")return json({error:"Session is not active"},409);
    const it=await env.DB.prepare("SELECT * FROM lesson_session_items WHERE session_id=? AND position=? AND answered=0").bind(sid,pos-1).first();
    if(!it)return json({error:"Question unavailable"},400);
    const norm=x=>String(x||"").toLowerCase().trim().replace(/[.,!?;:'"“”]/g,"").replace(/\s+/g," "),ok=norm(answer)===norm(it.expected_answer);
    const claimToken=crypto.randomUUID();
    const guard="EXISTS (SELECT 1 FROM lesson_session_items WHERE id=? AND submission_token=?)";
    const statements=[
      env.DB.prepare("UPDATE lesson_session_items SET answered=1,is_correct=?,user_answer=?,submission_token=? WHERE id=? AND answered=0 AND EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='active')").bind(ok?1:0,answer,claimToken,it.id,sid,user.id),
      env.DB.prepare("UPDATE lesson_sessions SET correct_answers=correct_answers+? WHERE id=? AND user_id=? AND status='active' AND "+guard).bind(ok?1:0,sid,user.id,it.id,claimToken)
    ];
    if(!ok){
      const mistake=it.grammar_question_id?JSON.stringify({grammar_question_id:it.grammar_question_id}):JSON.stringify({vocabulary_id:it.vocabulary_id});
      statements.push(env.DB.prepare("UPDATE lesson_sessions SET mistakes_json=json_insert(COALESCE(mistakes_json,'[]'),'$[#]',json(?)) WHERE id=? AND user_id=? AND "+guard).bind(mistake,sid,user.id,it.id,claimToken));
      statements.push(env.DB.prepare("INSERT OR IGNORE INTO user_hearts(user_id,hearts) SELECT ?,5 WHERE "+guard).bind(user.id,it.id,claimToken));
      statements.push(env.DB.prepare("UPDATE user_hearts SET hearts=MAX(0,hearts-1),updated_at=CASE WHEN hearts=1 THEN CURRENT_TIMESTAMP ELSE updated_at END WHERE user_id=? AND "+guard).bind(user.id,it.id,claimToken));
    }
    let skillKey;
    let translation;
    let example=null;
    if(it.grammar_question_id){
      const gq=await env.DB.prepare("SELECT grammar_topic_id,explanation FROM lesson_grammar_questions WHERE id=?").bind(it.grammar_question_id).first();
      if(!gq)return json({error:"Grammar question data unavailable"},500);
      skillKey="grammar:"+gq.grammar_topic_id;
      translation=gq.explanation||"Повтори правило и примеры.";
    }else{
      const w=await env.DB.prepare("SELECT translation,example_sentence FROM vocabulary WHERE id=?").bind(it.vocabulary_id).first();
      skillKey="word:"+it.vocabulary_id;
      translation=w?.translation;
      example=w?.example_sentence??null;
      const progressSql=ok
        ? "INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,last_reviewed_at) SELECT ?,?,'learning',1,1,CURRENT_TIMESTAMP WHERE "+guard+" ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET status='learning',repetitions=user_word_progress.repetitions+1,correct_streak=user_word_progress.correct_streak+1,last_reviewed_at=CURRENT_TIMESTAMP"
        : "INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,last_reviewed_at) SELECT ?,?,'learning',0,0,CURRENT_TIMESTAMP WHERE "+guard+" ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET status='learning',correct_streak=0,last_reviewed_at=CURRENT_TIMESTAMP";
      statements.push(env.DB.prepare(progressSql).bind(user.id,it.vocabulary_id,it.id,claimToken));
    }
    statements.push(env.DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct,response_ms,hint_used) SELECT ?,?,?,?,?,? WHERE "+guard).bind(user.id,String(it.id),skillKey,ok?1:0,responseMs,hintUsed?1:0,it.id,claimToken));
    statements.push(...await prepareLearningAttemptStatements(env.DB,{userId:user.id,skillKey,isCorrect:ok,responseMs,hintUsed,claimItemId:it.id,claimToken}));
    statements.push(...await prepareIrtLiteStatements(env.DB,{userId:user.id,skillKey,isCorrect:ok,claimItemId:it.id,claimToken}));
    const results=await env.DB.batch(statements);
    if(Number(results?.[0]?.meta?.changes??0)!==1)return json({error:"Question was already answered. Refresh the lesson to continue."},409);
    const hearts=await env.DB.prepare("SELECT hearts FROM user_hearts WHERE user_id=?").bind(user.id).first();
    return json(buildLessonAnswerResponse({correct:ok,expected:it.expected_answer,translation,example,hearts:hearts?.hearts??5,isGrammar:Boolean(it.grammar_question_id)}));
  }
  if(request.method==="POST"&&url.pathname==="/api/session/complete"){
    const b=await request.json(),sid=String(b.session_id||""),s=await env.DB.prepare("SELECT * FROM lesson_sessions WHERE id=? AND user_id=?").bind(sid,user.id).first();
    if(!s)return json({error:"Session not found"},404);
    if(s.status==="completed")return json({ok:true,already_completed:true,xp:0,xp_awarded:0});
    if(s.status!=="active")return json({error:"Session is not active"},409);
    const left=await env.DB.prepare("SELECT COUNT(*) n FROM lesson_session_items WHERE session_id=? AND answered=0").bind(sid).first();
    if(left?.n)return json({error:"Answer every question first"},400);
    const wrongRows=await env.DB.prepare("SELECT id,submission_token FROM lesson_session_items WHERE session_id=? AND is_correct=0").bind(sid).all();
    const wrongItems=wrongRows.results||[];
    if(wrongItems.length){
      const retryPredicate=wrongItems.map(()=>"(id=? AND submission_token IS ? AND is_correct=0)").join(" OR ");
      const retryBindings=wrongItems.flatMap(item=>[item.id,item.submission_token??null]);
      const retryStatements=[
        env.DB.prepare("UPDATE lesson_sessions SET correct_answers=0,total_questions=(SELECT COUNT(*) FROM lesson_session_items WHERE session_id=?) WHERE id=? AND user_id=? AND status='active' AND EXISTS (SELECT 1 FROM lesson_session_items WHERE session_id=? AND ("+retryPredicate+"))").bind(sid,sid,user.id,sid,...retryBindings),
        ...wrongItems.map(item=>env.DB.prepare("UPDATE lesson_session_items SET answered=0,is_correct=NULL,user_answer=NULL,submission_token=NULL WHERE id=? AND is_correct=0 AND submission_token IS ?").bind(item.id,item.submission_token??null))
      ];
      await env.DB.batch(retryStatements);
      return json({ok:false,retry:wrongItems.length,score:s.correct_answers,total:s.total_questions,message:"Ошибки возвращены в конец урока. Повтори их, чтобы завершить занятие."});
    }
    const final=await env.DB.prepare("SELECT SUM(CASE WHEN is_correct=1 THEN 1 ELSE 0 END) score,COUNT(*) total FROM lesson_session_items WHERE session_id=?").bind(sid).first();
    const score=final?.score||0,total=final?.total||s.total_questions,passed=score>=Math.ceil(total*.75),xp=passed?(s.step_type==="legendary"?40:s.step_type==="review"||s.step_type==="listening"?10:20):5;
    const completedAt=new Date().toISOString();
    const dailyDate=getUserLocalDate(user,env.DEFAULT_TIMEZONE);
    const previousDailyDate=new Date(dailyDate+"T00:00:00.000Z");
    previousDailyDate.setUTCDate(previousDailyDate.getUTCDate()-1);
    const previousDailyDateKey=previousDailyDate.toISOString().slice(0,10);
    const before=[
      env.DB.prepare("UPDATE lesson_sessions SET status='completed',correct_answers=?,total_questions=?,completed_at=? WHERE id=? AND user_id=? AND status='active'").bind(score,total,completedAt,sid,user.id)
    ];
    if(passed&&(s.step_type==="core"||s.step_type==="test")){
      before.push(env.DB.prepare("INSERT INTO lesson_tests(lesson_id,user_id,score,total_questions,passed) SELECT ?,?,?,?,1 WHERE EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)").bind(s.lesson_id,user.id,score,total,sid,user.id,completedAt));
    }
    before.push(
      env.DB.prepare("INSERT INTO user_streaks(user_id,current_streak,longest_streak,last_activity_date) SELECT ?,1,1,? WHERE EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?) ON CONFLICT(user_id) DO UPDATE SET current_streak=CASE WHEN user_streaks.last_activity_date=excluded.last_activity_date THEN user_streaks.current_streak WHEN user_streaks.last_activity_date=? THEN user_streaks.current_streak+1 ELSE 1 END,longest_streak=MAX(user_streaks.longest_streak,CASE WHEN user_streaks.last_activity_date=excluded.last_activity_date THEN user_streaks.current_streak WHEN user_streaks.last_activity_date=? THEN user_streaks.current_streak+1 ELSE 1 END),last_activity_date=excluded.last_activity_date").bind(user.id,dailyDate,sid,user.id,completedAt,previousDailyDateKey,previousDailyDateKey),
      env.DB.prepare("INSERT OR IGNORE INTO daily_assignments(user_id,assignment_date,words_target,words_completed) SELECT ?,?,?,0 WHERE EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)").bind(user.id,dailyDate,user.daily_word_goal,sid,user.id,completedAt),
      env.DB.prepare("INSERT OR IGNORE INTO daily_word_log(user_id,assignment_date,vocabulary_id) SELECT DISTINCT ?,?,vocabulary_id FROM lesson_session_items WHERE session_id=? AND grammar_question_id IS NULL AND EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)").bind(user.id,dailyDate,sid,sid,user.id,completedAt),
      env.DB.prepare("UPDATE daily_assignments SET words_completed=MIN(words_target,(SELECT COUNT(*) FROM daily_word_log WHERE user_id=? AND assignment_date=?)) WHERE user_id=? AND assignment_date=? AND EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)").bind(user.id,dailyDate,user.id,dailyDate,sid,user.id,completedAt)
    );
    const award=await awardXp(env,{
      awardKey:"lesson:"+sid,userId:user.id,activityType:"lesson_completed",xpDelta:xp,
      metadata:{lesson_id:s.lesson_id,score,total},source:"mini_app",createdAt:completedAt,
      before,guardSql:"EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)",
      guardBindings:[sid,user.id,completedAt]
    });
    if(!award.awarded)return json({ok:true,already_completed:true,xp:0,xp_awarded:0});
    return json({ok:true,passed,score,total,xp:award.xp_awarded,xp_awarded:award.xp_awarded});
  }
  if (request.method === "POST" && url.pathname === "/api/word-progress") {
    const body = await request.json();
    const wordId = Number(body.vocabulary_id);
    if (!Number.isInteger(wordId) || wordId < 1 || body.status !== "learned") return json({ error: "Invalid progress update" }, 400);
    const word = await env.DB.prepare("SELECT id FROM vocabulary WHERE id=?").bind(wordId).first();
    if (!word) return json({ error: "Word not found" }, 404);
    const learnedAt=new Date().toISOString();
    const dailyDate=getUserLocalDate(user,env.DEFAULT_TIMEZONE);
    const award=await awardXp(env,{
      awardKey:"word-learned:"+user.id+":"+wordId,userId:user.id,activityType:"word_learned",xpDelta:5,
      metadata:{vocabulary_id:wordId},source:"mini_app",createdAt:learnedAt,
      before:[
        env.DB.prepare("INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,next_review_at,last_reviewed_at) VALUES(?,?,'learned',1,1,datetime('now','+1 day'),?) ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET status='learned',repetitions=user_word_progress.repetitions+1,correct_streak=user_word_progress.correct_streak+1,next_review_at=datetime('now','+1 day'),last_reviewed_at=? WHERE user_word_progress.status<>'learned'").bind(user.id,wordId,learnedAt,learnedAt),
        env.DB.prepare("INSERT OR IGNORE INTO daily_assignments(user_id,assignment_date,words_target,words_completed) VALUES(?,?,?,0)").bind(user.id,dailyDate,user.daily_word_goal),
        env.DB.prepare("INSERT OR IGNORE INTO daily_word_log(user_id,assignment_date,vocabulary_id) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM user_word_progress WHERE user_id=? AND vocabulary_id=? AND status='learned' AND last_reviewed_at=?)").bind(user.id,dailyDate,wordId,user.id,wordId,learnedAt),
        env.DB.prepare("UPDATE daily_assignments SET words_completed=MIN(words_target,(SELECT COUNT(*) FROM daily_word_log WHERE user_id=? AND assignment_date=?)) WHERE user_id=? AND assignment_date=?").bind(user.id,dailyDate,user.id,dailyDate)
      ],
      guardSql:"EXISTS (SELECT 1 FROM user_word_progress WHERE user_id=? AND vocabulary_id=? AND status='learned' AND last_reviewed_at=?)",
      guardBindings:[user.id,wordId,learnedAt]
    });
    return json({ok:true,xp_awarded:award.xp_awarded});
  }

  if (request.method === "POST" && url.pathname === "/api/dialogue/transcribe") {
    const form = await request.formData();
    const sessionId = String(form.get("session_id") || "").slice(0,80);
    const audioFile = form.get("audio");
    if (!sessionId) return json({ error: "Сначала начни разговор." }, 400);
    const session = await env.DB.prepare("SELECT id FROM dialogue_sessions WHERE id=? AND user_id=? AND status='active'").bind(sessionId,user.id).first();
    if (!session) return json({ error: "Активный разговор не найден. Начни сценарий заново." }, 404);
    if (!audioFile || typeof audioFile.arrayBuffer !== "function" || !audioFile.size) return json({ error: "Не найден аудиофайл." }, 400);
    if (audioFile.size > 10 * 1024 * 1024) return json({ error: "Запись слишком большая. Максимум 10 МБ." }, 413);
    try {
      const transcript = await transcribeWithCloudflare(env, await audioFile.arrayBuffer());
      return json({ ok: true, transcript });
    } catch (error) {
      return json({ error: error.message || "Не удалось распознать аудио." }, 502);
    }
  }

  if (request.method === "POST" && url.pathname === "/api/voice/attempt") {
    let vocabularyId = 0;
    let transcript = "";
    if ((request.headers.get("content-type") || "").includes("multipart/form-data")) {
      const form = await request.formData();
      vocabularyId = Number(form.get("vocabulary_id"));
      const audioFile = form.get("audio");
      if (!audioFile || typeof audioFile.arrayBuffer !== "function") return json({ error: "Не найден аудиофайл." }, 400);
      if (audioFile.size > 10 * 1024 * 1024) return json({ error: "Запись слишком большая. Максимум 10 МБ." }, 413);
      try {
        transcript = await transcribeWithCloudflare(env, await audioFile.arrayBuffer());
      } catch (error) {
        return json({ error: error.message || "Не удалось распознать аудио." }, 502);
      }
    } else {
      const body = await request.json();
      vocabularyId = Number(body.vocabulary_id);
      transcript = String(body.transcript || "").trim().slice(0,300);
    }
    if (!Number.isInteger(vocabularyId) || vocabularyId < 1 || !transcript) return json({ error: "Нужно выбрать слово и произнести его." }, 400);
    const dailyLimit = Math.min(Number(user.daily_word_goal) || 10, 20);
    const dailyWords = await env.DB.prepare(`SELECT v.id FROM vocabulary v LEFT JOIN user_word_progress p ON p.vocabulary_id=v.id AND p.user_id=? WHERE p.vocabulary_id IS NULL OR p.status='new' ORDER BY CASE WHEN p.status='new' THEN 0 ELSE 1 END,v.unit_number,v.id LIMIT ?`).bind(user.id,dailyLimit).all();
    if (!(dailyWords.results || []).some(v=>Number(v.id)===vocabularyId)) return json({ error: "Это слово не входит в твой дневной набор." }, 403);
    const target = await env.DB.prepare("SELECT word FROM vocabulary WHERE id=?").bind(vocabularyId).first();
    if (!target) return json({ error: "Слово не найдено." }, 404);
    const comparison = compareSpeechText(target.word, transcript);
    const score = comparison.score;
    const feedback = score >= 95
      ? "Whisper распознал целевое слово. Это проверка совпадения текста, а не фонетическая оценка звуков."
      : score >= 75
        ? "Похоже, почти получилось. Повтори медленнее и чётче. Проверка оценивает только распознанный текст."
        : "Распознанный текст отличается от целевого. Послушай образец ещё раз и повтори.";
    await env.DB.prepare("INSERT INTO voice_attempts(user_id,vocabulary_id,transcript,pronunciation_score,feedback) VALUES(?,?,?,?,?)").bind(user.id,vocabularyId,transcript,score,feedback).run();
    await env.DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct) VALUES(?,?,?,?)").bind(user.id,"voice:"+vocabularyId+":"+Date.now(),"pronunciation:"+vocabularyId,score>=90?1:0).run();
    return json({ok:true,score,transcript,expected:target.word,feedback,assessment_type:"cloudflare_whisper_text_match",phoneme_assessment:false});
  }
  return json({ error: "Not found" }, 404);
}

export default {
  async scheduled(controller, env, ctx) {
    if (!env.TELEGRAM_BOT_TOKEN) return;
    const now = new Date();
    const users = await env.DB.prepare("SELECT id,telegram_id,display_name,daily_word_goal,reminder_time,timezone FROM users WHERE reminder_enabled=1").all();
    for (const user of users.results || []) {
      try {
        const parts = new Intl.DateTimeFormat("en-CA", { timeZone: user.timezone || "Europe/Amsterdam", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23" }).formatToParts(now);
        const part = key => parts.find(x => x.type === key)?.value || "";
        const date = part("year")+"-"+part("month")+"-"+part("day");
        const time = part("hour")+":"+part("minute");
        if (time !== (user.reminder_time || "09:00")) continue;
        const logged = await env.DB.prepare("INSERT OR IGNORE INTO reminder_log(user_id,reminder_date,reminder_type) VALUES(?,?,'daily')").bind(user.id,date).run();
        if (!(logged.meta?.changes > 0)) continue;
        const progress = await env.DB.prepare("SELECT words_completed,words_target FROM daily_assignments WHERE user_id=? AND assignment_date=?").bind(user.id,date).first();
        const completed = progress?.words_completed || 0;
        const target = progress?.words_target || user.daily_word_goal || 10;
        const message = completed >= target
          ? "🌟 Отличная работа! Дневная цель уже выполнена. Загляни на короткое повторение, чтобы закрепить слова."
          : "⏰ Время для английского!\n\nСегодня твоя цель — "+target+" слов. Выполнено: "+completed+"/"+target+".\n\nНачни занятие: /study";
        await sendMessage(env,user.telegram_id,message);
      } catch (error) {
        console.error("Daily reminder failed", user.id, error?.message || error);
      }
    }
  },
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET,POST,OPTIONS" } });
    const url = new URL(request.url);
    try {
      if (url.pathname === "/connect" && request.method === "GET") {
        return new Response(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Подключение бота</title><body style="font:16px system-ui;max-width:480px;margin:40px auto;padding:20px"><h2>Подключить Telegram-бота</h2><p>Вставь значение TELEGRAM_WEBHOOK_SECRET из Cloudflare. Оно отправится только нашему серверу по HTTPS.</p><form id="f"><input id="s" type="password" autocomplete="off" required placeholder="Webhook secret" style="box-sizing:border-box;width:100%;padding:14px"><button style="margin-top:12px;padding:14px;width:100%">Подключить бота</button></form><pre id="r"></pre><script>document.getElementById('f').onsubmit=async e=>{e.preventDefault();const r=await fetch('/connect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({secret:document.getElementById('s').value})});const j=await r.json();document.getElementById('r').textContent=j.ok?'Готово! Telegram подключён. Теперь открой бота и отправь /start.':('Ошибка: '+(j.error||'не удалось подключить'));document.getElementById('s').value='';}</script></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
      }
      if (url.pathname === "/connect" && request.method === "POST") {
        const body = await request.json();
        if (!env.TELEGRAM_WEBHOOK_SECRET || body.secret !== env.TELEGRAM_WEBHOOK_SECRET) return json({ ok: false, error: "Неверный секрет" }, 403);
        if (!env.TELEGRAM_BOT_TOKEN) return json({ ok: false, error: "Не задан TELEGRAM_BOT_TOKEN" }, 500);
        const result = await telegram("setWebhook", env.TELEGRAM_BOT_TOKEN, { url: "https://english-trainer.lomakindaniil2005.workers.dev/telegram/webhook", secret_token: env.TELEGRAM_WEBHOOK_SECRET });
        return json({ ok: true, description: "Webhook зарегистрирован", result });
      }

      if (url.pathname === "/knowledge-import" && request.method === "GET") {
        return new Response("<!doctype html>\n<html lang=\"ru\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Lera English — импорт базы знаний</title>\n<body style=\"font:16px system-ui;max-width:620px;margin:28px auto;padding:18px;color:#26352d\">\n<h2>Импорт базы знаний Lera English</h2>\n<p>Выбери файл <b>Lera_English_Knowledge_Import_v4.json</b> и введи секрет вебхука Telegram. Импорт идёт порциями; повторная загрузка безопасна — уже добавленные фрагменты пропускаются.</p>\n<input id=\"secret\" type=\"password\" autocomplete=\"off\" placeholder=\"TELEGRAM_WEBHOOK_SECRET\" style=\"box-sizing:border-box;width:100%;padding:13px;margin:8px 0\">\n<input id=\"file\" type=\"file\" accept=\".json,application/json\" style=\"width:100%;padding:10px 0\">\n<button id=\"go\" style=\"width:100%;padding:14px;border:0;border-radius:12px;background:#246b55;color:white;font-weight:800\">Загрузить тексты в базу знаний</button>\n<pre id=\"status\" style=\"white-space:pre-wrap;background:#f3f5ee;padding:12px;border-radius:12px\">Ожидаю файл.</pre>\n<script>\nconst $=id=>document.getElementById(id);\n$(\"go\").onclick=async()=>{\n const file=$(\"file\").files[0],secret=$(\"secret\").value.trim(),status=$(\"status\"),button=$(\"go\");\n if(!file||!secret){status.textContent=\"Выбери JSON-файл и введи секрет.\";return;}\n button.disabled=true;let done=0,total=0;\n try{\n  const data=JSON.parse(await file.text());\n  if(data.source_key!==\"source_pack_v4\"||!Array.isArray(data.documents))throw new Error(\"Это не ожидаемый пакет Lera English v4.\");\n  total=Number(data.stats?.chunks)||data.documents.reduce((n,d)=>n+(d.chunks||[]).length,0);\n  status.textContent=\"Документов: \"+data.documents.length+\"; фрагментов: \"+total+\". Начинаю импорт…\";\n  for(let i=0;i<data.documents.length;i++){\n   const doc=data.documents[i],chunks=doc.chunks||[];\n   if(!chunks.length)continue;\n   for(let j=0;j<chunks.length;j+=40){\n    const response=await fetch(\"/knowledge-import\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({secret,document:doc,chunks:chunks.slice(j,j+40)})});\n    const result=await response.json();\n    if(!response.ok||!result.ok)throw new Error(result.error||(\"HTTP \"+response.status));\n    done+=Math.min(40,chunks.length-j);\n    status.textContent=\"Загружено фрагментов: \"+done+\" / \"+total+\"\\nДокумент: \"+doc.title+\"\\nПрогресс: \"+Math.round(done/Math.max(1,total)*100)+\"%\";\n   }\n  }\n  status.textContent=\"Готово. Обработано фрагментов: \"+done+\" / \"+total+\". База знаний доступна боту. 11 сканированных PDF в этот импорт не входят — для них нужен OCR.\";\n  $(\"secret\").value=\"\";\n }catch(error){status.textContent=\"Импорт остановлен. \"+(error.message||error)+\"\\nМожно выбрать тот же файл и запустить снова: дубликаты будут пропущены.\";}\n finally{button.disabled=false;}\n};\n</script></body></html>", { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
      }
      if (url.pathname === "/knowledge-import" && request.method === "POST") {
        const body = await request.json();
        if (!env.TELEGRAM_WEBHOOK_SECRET || body.secret !== env.TELEGRAM_WEBHOOK_SECRET) return json({ ok:false, error:"Неверный секрет" },403);
        const doc = body.document;
        const chunks = body.chunks;
        if (!doc || typeof doc.title !== "string" || !Array.isArray(chunks) || chunks.length > 40) return json({ ok:false,error:"Некорректная порция импорта" },400);
        if (chunks.some(c => typeof c.content !== "string" || c.content.length > 4000 || !/^[a-f0-9]{64}$/.test(String(c.content_hash||"")))) return json({ ok:false,error:"Некорректный фрагмент или SHA-256" },400);
        await env.DB.prepare(`INSERT INTO knowledge_sources(source_key,title,source_type,original_file,status,item_count,notes)
          VALUES('source_pack_v4','Lera English Source Knowledge Pack v4','source_archive_text','Lera_English_Source_Knowledge_Pack_v4.zip','partially_searchable_ocr_pending',125,'125 extracted text documents; 11 scanned PDFs remain OCR-pending; audio binaries are archived separately and not stored in D1.')
          ON CONFLICT(source_key) DO UPDATE SET status=excluded.status,item_count=excluded.item_count,notes=excluded.notes`).run();
        await env.DB.prepare(`INSERT OR IGNORE INTO knowledge_documents(source_key,title,document_type,level,pages,summary,metadata_json,status)
          VALUES('source_pack_v4',?,?,NULL,?,?,?,'searchable_text')`)
          .bind(doc.title,doc.document_type||"source_text",doc.pages||null,doc.summary||null,doc.metadata_json||null).run();
        const statements = chunks.map(c => env.DB.prepare(`INSERT OR IGNORE INTO knowledge_chunks(source_key,document_title,page_start,page_end,chunk_index,content,content_hash)
          VALUES('source_pack_v4',?,?,?,?,?,?)`).bind(doc.title,c.page_start??null,c.page_end??null,c.chunk_index,c.content,c.content_hash));
        const results = statements.length ? await env.DB.batch(statements) : [];
        const written = results.reduce((n,r)=>n+(r.meta?.changes||0),0);
        return json({ok:true,received:chunks.length,written});
      }
      if (url.pathname === "/import" && request.method === "GET") return new Response(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Импорт словаря</title><body style="font:16px system-ui;max-width:520px;margin:32px auto;padding:18px"><h2>Импорт словаря English File</h2><p>Выбери CSV-файл словаря, скачанный из чата.</p><input id="s" type="password" placeholder="TELEGRAM_WEBHOOK_SECRET" style="box-sizing:border-box;width:100%;padding:12px;margin:8px 0"><input id="f" type="file" accept=".csv,text/csv" style="width:100%;margin:12px 0"><button id="go" style="padding:14px;width:100%;border:0;border-radius:12px;background:#27994b;color:white;font-weight:700">Загрузить словарь в бота</button><pre id="r" style="white-space:pre-wrap"></pre><script>
function csv(s){const a=[];let row=[],v='',q=false;for(let i=0;i<s.length;i++){let c=s[i];if(q){if(c=='"'&&s[i+1]=='"'){v+='"';i++;}else if(c=='"')q=false;else v+=c;}else if(c=='"')q=true;else if(c==','){row.push(v);v='';}else if(c=='\\n'){row.push(v);a.push(row);row=[];v='';}else if(c!='\\r')v+=c;}row.push(v);if(row.length>1||row[0])a.push(row);const h=a.shift();return a.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||''])));}
document.getElementById('go').onclick=async()=>{const o=document.getElementById('r');try{const f=document.getElementById('f').files[0],secret=document.getElementById('s').value;if(!f||!secret){o.textContent='Выбери CSV и введи секрет.';return;}const rows=csv((await f.text()).replace(/^\\uFEFF/,''));o.textContent='Передаю '+rows.length+' записей…';const x=await fetch('/import',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({secret,rows})});const d=await x.json();o.textContent=d.ok?'Импорт завершён. Слов: '+d.vocabulary+'; разделов: '+d.lessons+'. Переводы пока нужно заполнить отдельно.':'Ошибка: '+(d.error||'не удалось импортировать');document.getElementById('s').value='';}catch(e){o.textContent='Ошибка: '+e.message;}};</script></body></html>`,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
      if (url.pathname === "/import" && request.method === "POST") {
        const body=await request.json();
        if(!env.TELEGRAM_WEBHOOK_SECRET||body.secret!==env.TELEGRAM_WEBHOOK_SECRET)return json({ok:false,error:"Неверный секрет"},403);
        if(!Array.isArray(body.rows)||!body.rows.length||body.rows.length>2000)return json({ok:false,error:"Некорректный файл"},400);
        const rows=body.rows.filter(r=>typeof r.word==="string"&&r.word.trim()&&/^\d+$/.test(String(r.unit_number)));
        if(!rows.length)return json({ok:false,error:"Нет корректных слов"},400);
        const units=[...new Set(rows.map(r=>Number(r.unit_number)))].sort((a,b)=>a-b);
        await env.DB.batch(units.map(n=>env.DB.prepare("INSERT OR IGNORE INTO lessons (level,unit_number,title,description,sort_order) VALUES ('Intermediate',?,?,?,?)").bind(n,"English File — File "+n,"Лексика и выражения из словаря English File Intermediate.",n)));
        for(let i=0;i<rows.length;i+=40){const c=rows.slice(i,i+40);await env.DB.batch(c.map(r=>env.DB.prepare("INSERT OR IGNORE INTO vocabulary (word,translation,transcription,part_of_speech,example_sentence,example_translation,level,unit_number,source) VALUES (?,?,?,?,?,?,?,?,?)").bind(r.word.trim(),r.translation||"",r.transcription||null,r.part_of_speech||null,r.example_sentence||null,r.example_translation||null,"Intermediate",Number(r.unit_number),r.source||"English File 4th Edition Intermediate Wordlist")));}
        for(let i=0;i<rows.length;i+=40){const c=rows.slice(i,i+40);await env.DB.batch(c.map((r,j)=>env.DB.prepare("INSERT OR IGNORE INTO lesson_words (lesson_id,vocabulary_id,sort_order) SELECT l.id,v.id,? FROM lessons l JOIN vocabulary v ON v.word=? AND v.level='Intermediate' WHERE l.level='Intermediate' AND l.unit_number=?").bind(i+j,r.word.trim(),Number(r.unit_number))));}
        const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM vocabulary WHERE source LIKE 'English File 4th Edition Intermediate Wordlist%'").first();
        const lessons=await env.DB.prepare("SELECT COUNT(*) AS n FROM lessons WHERE level='Intermediate' AND title LIKE 'English File — File %'").first();
        return json({ok:true,vocabulary:count?.n||0,lessons:lessons?.n||0,received:rows.length});
      }
      if (url.pathname === "/health") return json({ ok: true, service: "english-trainer" });
      if (STATIC_FILES[url.pathname] || url.pathname === "/") {
        const path = url.pathname === "/" ? "/index.html" : url.pathname;
        const types = { "/index.html": "text/html; charset=utf-8", "/style.css": "text/css; charset=utf-8", "/app.js": "text/javascript; charset=utf-8" };
        return new Response(STATIC_FILES[path] || "Not found", { headers: { "content-type": types[path] || "text/plain; charset=utf-8" } });
      }
      if (url.pathname === "/telegram/webhook" && request.method === "POST") return await handleWebhook(request, env);
      if (url.pathname.startsWith("/api/")) return await api(request, env);
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return json({ service: "English Trainer API", status: "ready" });
    } catch (error) {
      return json({ error: "Internal error", detail: error.message }, 500);
    }
  }
};
