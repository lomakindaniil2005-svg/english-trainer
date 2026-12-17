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
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const checkString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const encoder = new TextEncoder();
  const secretKey = await crypto.subtle.importKey("raw", encoder.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", secretKey, encoder.encode(botToken));
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(checkString)));
  const hex = [...signature].map(b => b.toString(16).padStart(2, "0")).join("");
  if (hex !== hash) return null;
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;
  try { return JSON.parse(params.get("user") || "null"); } catch { return null; }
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

async function handleWebhook(request, env) {
  if (env.TELEGRAM_WEBHOOK_SECRET && request.headers.get("x-telegram-bot-api-secret-token") !== env.TELEGRAM_WEBHOOK_SECRET) return json({ error: "Unauthorized" }, 401);
  const update = await request.json();
  const message = update.message;
  if (!message?.from || !message.chat?.id) return json({ ok: true });
  const user = await ensureUser(env.DB, message.from);
  const text = (message.text || "").trim();
  if (text.startsWith("/start")) {
    const keyboard = env.PUBLIC_APP_URL ? { inline_keyboard: [[{ text: "Открыть тренажёр", web_app: { url: env.PUBLIC_APP_URL } }]] } : undefined;
    await sendMessage(env, message.chat.id, `Привет, ${user.display_name}! 👋\n\nЯ помогу учить английские слова каждый день. Твоя цель — ${user.daily_word_goal} слов в день.\n\nНастроить цель: /goal 15\nПрогресс: /progress`, keyboard);
  } else if (text.startsWith("/goal")) {
    const goal = Number(text.split(/\s+/)[1]);
    if (!Number.isInteger(goal) || goal < 3 || goal > 100) {
      await sendMessage(env, message.chat.id, "Укажи цель от 3 до 100 слов: /goal 10");
    } else {
      await env.DB.prepare("UPDATE users SET daily_word_goal = ?, updated_at=CURRENT_TIMESTAMP WHERE id = ?").bind(goal, user.id).run();
      await sendMessage(env, message.chat.id, `Готово! Новая цель — ${goal} слов в день. 🎯`);
    }
  } else if (text.startsWith("/progress")) {
    const row = await env.DB.prepare("SELECT COUNT(*) AS learned FROM user_word_progress WHERE user_id = ? AND status = 'learned'").bind(user.id).first();
    const xp = await env.DB.prepare("SELECT COALESCE(SUM(xp_delta),0) AS xp FROM user_activity WHERE user_id = ?").bind(user.id).first();
    await sendMessage(env, message.chat.id, `📚 Выучено слов: ${row?.learned || 0}\n⭐ Опыт: ${xp?.xp || 0}\n🎯 Цель в день: ${user.daily_word_goal}`);
  } else {
    await sendMessage(env, message.chat.id, "Используй /start, /goal 10 или /progress. Скоро здесь появятся голосовые уроки.");
  }
  return json({ ok: true });
}

async function api(request, env) {
  const url = new URL(request.url);
  const initData = request.headers.get("authorization")?.replace(/^tma\s+/i, "") || url.searchParams.get("initData") || "";
  const tgUser = await validateInitData(initData, env.TELEGRAM_BOT_TOKEN);
  if (!tgUser) return json({ error: "Valid Telegram Mini App initData required" }, 401);
  const user = await ensureUser(env.DB, tgUser);
  if (request.method === "GET" && url.pathname === "/api/bootstrap") {
    const progress = await env.DB.prepare("SELECT COUNT(*) AS learned FROM user_word_progress WHERE user_id = ? AND status='learned'").bind(user.id).first();
    const xp = await env.DB.prepare("SELECT COALESCE(SUM(xp_delta),0) AS xp FROM user_activity WHERE user_id = ?").bind(user.id).first();
    const due = await env.DB.prepare("SELECT COUNT(*) AS due FROM user_word_progress WHERE user_id = ? AND next_review_at <= datetime('now')").bind(user.id).first();
    return json({ user, stats: { learned: progress?.learned || 0, xp: xp?.xp || 0, due: due?.due || 0 } });
  }
  if (request.method === "POST" && url.pathname === "/api/settings") {
    const body = await request.json();
    const goal = Number(body.daily_word_goal);
    if (!Number.isInteger(goal) || goal < 3 || goal > 100) return json({ error: "daily_word_goal must be between 3 and 100" }, 400);
    const enabled = body.reminder_enabled === false ? 0 : 1;
    const time = typeof body.reminder_time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(body.reminder_time) ? body.reminder_time : user.reminder_time;
    await env.DB.prepare("UPDATE users SET daily_word_goal=?, reminder_enabled=?, reminder_time=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(goal, enabled, time, user.id).run();
    return json({ ok: true });
  }
  if (request.method === "GET" && url.pathname === "/api/leaderboard") {
    const rows = await env.DB.prepare(`SELECT u.display_name, COALESCE(SUM(a.xp_delta),0) AS xp
      FROM users u LEFT JOIN user_activity a ON a.user_id=u.id AND a.created_at >= datetime('now','-7 days')
      GROUP BY u.id ORDER BY xp DESC LIMIT 50`).all();
    return json({ leaderboard: rows.results || [] });
  }
  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET,POST,OPTIONS" } });
    const url = new URL(request.url);
    try {
      if (url.pathname === "/health") return json({ ok: true, service: "english-trainer" });
      if (url.pathname === "/telegram/webhook" && request.method === "POST") return await handleWebhook(request, env);
      if (url.pathname.startsWith("/api/")) return await api(request, env);
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return json({ service: "English Trainer API", status: "ready" });
    } catch (error) {
      return json({ error: "Internal error", detail: error.message }, 500);
    }
  }
};
