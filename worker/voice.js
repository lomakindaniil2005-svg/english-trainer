const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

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

async function sendMessage(env, chatId, text) {
  await telegram("sendMessage", env.TELEGRAM_BOT_TOKEN, {
    chat_id: chatId,
    text,
    parse_mode: "HTML"
  });
}

function speechConfig(env) {
  return {
    key: env.AZURE_SPEECH_KEY,
    region: env.AZURE_SPEECH_REGION,
    locale: env.AZURE_SPEECH_LOCALE || "en-GB",
    voice: env.AZURE_SPEECH_VOICE || "en-GB-SoniaNeural"
  };
}

function requireSpeech(env) {
  const config = speechConfig(env);
  if (!config.key || !config.region) {
    throw new Error("Голосовой тренажёр ещё не подключён. Нужны секрет AZURE_SPEECH_KEY и регион AZURE_SPEECH_REGION в Cloudflare.");
  }
  return config;
}

function encodeBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}


export async function transcribeWithCloudflare(env, audio) {
  if (!env.AI) throw new Error("Cloudflare Workers AI не подключён к Worker (binding AI).");
  const bytes = audio instanceof Uint8Array ? audio : new Uint8Array(audio);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  const base64 = btoa(binary);
  const result = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
    audio: base64,
    task: "transcribe",
    language: "en"
  });
  const transcript = String(result?.text || "").trim().slice(0, 500);
  if (!transcript) throw new Error("Не удалось распознать речь. Запиши слово ещё раз.");
  return transcript;
}

export function compareSpeechText(expectedText, actualText) {
  const normalize = value => String(value || "").toLowerCase().normalize("NFKC")
    .replace(/[^a-z0-9' -]/g, "").replace(/\s+/g, " ").trim();
  const expected = normalize(expectedText);
  const actual = normalize(actualText);
  if (!expected || !actual) return { score: 0, expected, actual };
  const previous = Array.from({ length: expected.length + 1 }, (_, i) => i);
  let row;
  for (let i = 1; i <= actual.length; i++) {
    row = [i];
    for (let j = 1; j <= expected.length; j++) {
      row[j] = Math.min(row[j - 1] + 1, previous[j] + 1,
        previous[j - 1] + (actual[i - 1] === expected[j - 1] ? 0 : 1));
    }
    for (let j = 0; j <= expected.length; j++) previous[j] = row[j];
  }
  const distance = previous[expected.length] || 0;
  return { score: Math.max(0, Math.round((1 - distance / Math.max(1, expected.length, actual.length)) * 100)), expected, actual };
}

async function synthesizeVoice(env, text) {
  const config = requireSpeech(env);
  const safeText = String(text).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;" }[c]));
  const ssml = `<speak version="1.0" xml:lang="${config.locale}"><voice name="${config.voice}"><prosody rate="0%">${safeText}</prosody></voice></speak>`;
  const response = await fetch(`https://${config.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": config.key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "ogg-16khz-16bit-mono-opus",
      "User-Agent": "Lera-English"
    },
    body: ssml
  });
  if (!response.ok) throw new Error(`Azure TTS error: ${response.status}`);
  return await response.arrayBuffer();
}

async function sendVoice(env, chatId, text) {
  const audio = await synthesizeVoice(env, text);
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("voice", new Blob([audio], { type: "audio/ogg" }), "lera-english.ogg");
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendVoice`, {
    method: "POST",
    body: form
  });
  const result = await response.json();
  if (!result.ok) throw new Error(result.description || "Telegram sendVoice failed");
  return result.result;
}

async function nextTarget(env, user) {
  const dailyLimit = Math.min(Number(user.daily_word_goal) || 10, 20);
  await env.DB.prepare("INSERT OR IGNORE INTO daily_assignments(user_id,assignment_date,words_target,words_completed) VALUES(?,date('now'),?,0)")
    .bind(user.id, user.daily_word_goal || 10).run();
  const completed = await env.DB.prepare("SELECT COUNT(*) AS n FROM daily_word_log WHERE user_id=? AND assignment_date=date('now')")
    .bind(user.id).first();
  if ((completed?.n || 0) >= dailyLimit) return null;
  return await env.DB.prepare(`SELECT v.id,v.word,v.translation,v.transcription
    FROM vocabulary v
    LEFT JOIN user_word_progress p ON p.vocabulary_id=v.id AND p.user_id=?
    WHERE (p.vocabulary_id IS NULL OR p.status='new' OR p.next_review_at <= datetime('now') OR (p.status='learning' AND p.next_review_at IS NULL))
      AND NOT EXISTS (SELECT 1 FROM daily_word_log d WHERE d.user_id=? AND d.assignment_date=date('now') AND d.vocabulary_id=v.id)
    ORDER BY CASE WHEN p.next_review_at IS NOT NULL AND p.next_review_at <= datetime('now') THEN 0
                  WHEN p.status='learning' AND p.next_review_at IS NULL THEN 1 ELSE 2 END,
             COALESCE(v.unit_number,999999),v.id LIMIT 1`).bind(user.id,user.id).first();
}

export async function startVoiceSession(env, chatId, user) {
  try {
    const azureReady = !!(env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION);
    if (!azureReady && !env.AI) throw new Error("Голосовой тренажёр не подключён. Нужен Cloudflare Workers AI binding AI.");
    const target = await nextTarget(env, user);
    if (!target) {
      await sendMessage(env, chatId, "🎉 На сегодня голосовая практика завершена! Ты выполнил дневную цель или пока нет новых слов. Загляни завтра — продолжим.");
      return;
    }
    await env.DB.prepare("INSERT OR IGNORE INTO user_word_progress(user_id,vocabulary_id,status) VALUES(?,?,'new')")
      .bind(user.id,target.id).run();
    await env.DB.prepare(`INSERT INTO voice_sessions(user_id,chat_id,vocabulary_id,status,attempt_count,updated_at)
      VALUES(?,?,?,'pending',0,CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET chat_id=excluded.chat_id,vocabulary_id=excluded.vocabulary_id,status='pending',attempt_count=0,updated_at=CURRENT_TIMESTAMP`)
      .bind(user.id,String(chatId),target.id).run();
    const instruction = azureReady
      ? "Послушай образец и отправь голосовое. Azure проверит фонемы и плавность речи."
      : "Отправь голосовое. Whisper распознает сказанное и сравнит текст с заданием; точность отдельных звуков не измеряется.";
    await sendMessage(env, chatId, `🎧 <b>Слово для тренировки:</b> ${escapeHtml(target.word)}\n\n${instruction}`);
    if (azureReady) await sendVoice(env, chatId, target.word);
    else await sendMessage(env, chatId, "🔊 Образец: " + escapeHtml(target.word) + "\nПока можно прослушать образец в приложении через кнопку «Прослушать».");
  } catch (error) {
    await sendMessage(env, chatId, `⚠️ Не удалось запустить голосовую практику. ${escapeHtml(error.message || "Попробуй позже.")}`);
  }
}

async function getTelegramVoice(env, fileId) {
  const file = await telegram("getFile", env.TELEGRAM_BOT_TOKEN, { file_id: fileId });
  if (!file?.file_path) throw new Error("Telegram не вернул файл голосового сообщения.");
  const response = await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_BOT_TOKEN}/${file.file_path}`);
  if (!response.ok) throw new Error("Не удалось скачать голосовое сообщение из Telegram.");
  if (Number(response.headers.get("content-length") || 0) > 10 * 1024 * 1024) throw new Error("Запись слишком большая. Отправь короткое голосовое до 10 МБ.");
  const audio = await response.arrayBuffer();
  if (audio.byteLength > 10 * 1024 * 1024) throw new Error("Запись слишком большая. Отправь короткое голосовое до 10 МБ.");
  return audio;
}

export async function assessPronunciation(env, audio, referenceText, contentType = "audio/ogg; codecs=opus") {
  const config = requireSpeech(env);
  const assessment = {
    ReferenceText: referenceText,
    GradingSystem: "HundredMark",
    Granularity: "Phoneme",
    Dimension: "Comprehensive",
    EnableMiscue: true
  };
  const response = await fetch(`https://${config.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${encodeURIComponent(config.locale)}&format=detailed`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": config.key,
      "Content-Type": contentType,
      "Accept": "application/json",
      "Pronunciation-Assessment": encodeBase64(JSON.stringify(assessment)),
      "EnableProsodyAssessment": "True"
    },
    body: audio
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`Azure pronunciation assessment error: ${response.status} ${raw.slice(0,240)}`);
  let result;
  try { result = JSON.parse(raw); } catch { throw new Error("Сервис оценки вернул некорректный ответ."); }
  const best = result.NBest?.[0];
  const scores = best?.PronunciationAssessment;
  if (result.RecognitionStatus !== "Success" || !best || !scores) {
    throw new Error("Не удалось разобрать произношение. Запиши слово ещё раз, ближе к микрофону.");
  }
  return { result, best, scores };
}

function phonemeFeedback(best) {
  const weak = [];
  for (const word of best.Words || []) {
    const direct = word.Phonemes || [];
    const nested = (word.Syllables || []).flatMap(s => s.Phonemes || []);
    for (const phoneme of [...direct, ...nested]) {
      const score = Number(phoneme.PronunciationAssessment?.AccuracyScore);
      if (Number.isFinite(score) && score < 70 && phoneme.Phoneme) {
        weak.push({ phoneme: phoneme.Phoneme, score: Math.round(score) });
      }
    }
  }
  return weak.slice(0,3);
}

export async function processVoiceReply(env, message, user) {
  const chatId = message.chat.id;
  const session = await env.DB.prepare(`SELECT s.vocabulary_id,s.attempt_count,v.word
    FROM voice_sessions s JOIN vocabulary v ON v.id=s.vocabulary_id
    WHERE s.user_id=? AND s.chat_id=? AND s.status='pending'`)
    .bind(user.id,String(chatId)).first();
  if (!session) {
    await sendMessage(env, chatId, "Сначала запусти тренировку командой /voice — я пришлю слово и образец произношения.");
    return;
  }
  try {
    const audio = await getTelegramVoice(env, message.voice.file_id);
    if (!(env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION) && env.AI) {
      const transcript = await transcribeWithCloudflare(env, audio);
      const comparison = compareSpeechText(session.word, transcript);
      const feedback = comparison.score >= 95
        ? "Whisper распознал целевое слово. Это проверка совпадения текста, а не фонетическая оценка звуков."
        : comparison.score >= 70
          ? "Похоже, близко. Повтори медленнее и чётче. Проверка оценивает только распознанный текст."
          : "Распознанный текст отличается от задания. Послушай образец в приложении и повтори.";
      await env.DB.prepare("INSERT INTO voice_attempts(user_id,vocabulary_id,transcript,pronunciation_score,feedback,assessment_json) VALUES(?,?,?,?,?,?)")
        .bind(user.id,session.vocabulary_id,transcript,comparison.score,feedback,JSON.stringify({assessment_type:"cloudflare_whisper_text_match",phoneme_assessment:false})).run();
      await env.DB.prepare("UPDATE voice_sessions SET attempt_count=attempt_count+1,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(user.id).run();
      await sendMessage(env,chatId,[
        "🎙️ <b>Результат распознавания</b>",
        "Совпадение текста: <b>" + comparison.score + "%</b>",
        "Система услышала: <b>" + escapeHtml(transcript) + "</b>",
        "Нужно произнести: <b>" + escapeHtml(session.word) + "</b>",
        escapeHtml(feedback),
        "",
        "Важно: Whisper распознаёт речь, но не измеряет точность отдельных фонем, акцент или интонацию."
      ].join("\n"));
      return;
    }
    const assessed = await assessPronunciation(env, audio, session.word);
    const { best, scores } = assessed;
    const accuracy = Number(scores.AccuracyScore ?? 0);
    const fluency = Number(scores.FluencyScore);
    const completeness = Number(scores.CompletenessScore);
    const prosody = Number(scores.ProsodyScore);
    const overall = Number(scores.PronScore ?? scores.PronunciationScore ?? accuracy);
    const transcript = String(best.Display ?? best.Lexical ?? "").slice(0,300);
    const passed = accuracy >= 80 && completeness >= 90;
    const feedback = passed
      ? "Хорошее произношение. Слово засчитано."
      : accuracy < 80
        ? "Распознанное слово может совпадать, но отдельные звуки пока звучат неточно. Послушай образец и повтори."
        : "Произнеси слово полностью и повтори без обрыва.";
    await env.DB.prepare("INSERT INTO voice_attempts(user_id,vocabulary_id,transcript,pronunciation_score,feedback,assessment_json) VALUES(?,?,?,?,?,?)")
      .bind(user.id,session.vocabulary_id,transcript,overall,feedback,JSON.stringify({
        accuracy,fluency:Number.isFinite(fluency)?fluency:null,
        completeness:Number.isFinite(completeness)?completeness:null,
        prosody:Number.isFinite(prosody)?prosody:null,
        words:best.Words||[]
      })).run();
    await env.DB.prepare("UPDATE voice_sessions SET attempt_count=attempt_count+1,updated_at=CURRENT_TIMESTAMP WHERE user_id=?")
      .bind(user.id).run();
    await env.DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct) VALUES(?,?,?,?)")
      .bind(user.id,"voice:"+session.vocabulary_id+":"+Date.now(),"pronunciation:"+session.vocabulary_id,passed?1:0).run();

    const lines = [
      `🎙️ <b>Результат: ${Math.round(overall)}%</b>`,
      `Точность звуков: <b>${Math.round(accuracy)}%</b>`,
      Number.isFinite(fluency) ? `Плавность: <b>${Math.round(fluency)}%</b>` : null,
      Number.isFinite(completeness) ? `Полнота: <b>${Math.round(completeness)}%</b>` : null,
      Number.isFinite(prosody) ? `Интонация и ритм: <b>${Math.round(prosody)}%</b>` : null,
      transcript ? `Система услышала: <b>${escapeHtml(transcript)}</b>` : null
    ].filter(Boolean);
    const weak = phonemeFeedback(best);
    if (weak.length) lines.push("Звуки, которые стоит повторить: " + weak.map(x=>`/${escapeHtml(x.phoneme)}/ (${x.score}%)`).join(", "));

    if (!passed) {
      lines.push("\nПопробуем ещё раз. Послушай образец и отправь новое голосовое.");
      await sendMessage(env,chatId,lines.join("\n"));
      if (env.AZURE_SPEECH_KEY && env.AZURE_SPEECH_REGION) await sendVoice(env,chatId,session.word);
      return;
    }

    const existing = await env.DB.prepare("SELECT status FROM user_word_progress WHERE user_id=? AND vocabulary_id=?")
      .bind(user.id,session.vocabulary_id).first();
    await env.DB.prepare(`INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,next_review_at,last_reviewed_at)
      VALUES(?,?,'learned',1,1,datetime('now','+1 day'),datetime('now'))
      ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET status='learned',repetitions=user_word_progress.repetitions+1,correct_streak=user_word_progress.correct_streak+1,next_review_at=datetime('now','+1 day'),last_reviewed_at=datetime('now')`)
      .bind(user.id,session.vocabulary_id).run();
    await env.DB.prepare("INSERT OR IGNORE INTO daily_word_log(user_id,assignment_date,vocabulary_id) VALUES(?,date('now'),?)")
      .bind(user.id,session.vocabulary_id).run();
    await env.DB.prepare("UPDATE daily_assignments SET words_completed=MIN(words_target,(SELECT COUNT(*) FROM daily_word_log WHERE user_id=? AND assignment_date=date('now'))) WHERE user_id=? AND assignment_date=date('now')")
      .bind(user.id,user.id).run();
    if (existing?.status !== "learned") {
      await env.DB.prepare("INSERT INTO user_activity(user_id,activity_type,xp_delta,metadata_json) VALUES(?,'pronunciation_passed',5,?)")
        .bind(user.id,JSON.stringify({vocabulary_id:session.vocabulary_id,score:overall,accuracy})).run();
    }
    await env.DB.prepare("UPDATE voice_sessions SET status='completed',updated_at=CURRENT_TIMESTAMP WHERE user_id=?")
      .bind(user.id).run();
    lines.push("\n✅ <b>Слово засчитано!</b> +5 XP");
    await sendMessage(env,chatId,lines.join("\n"));
    await startVoiceSession(env,chatId,user);
  } catch (error) {
    await sendMessage(env,chatId,`⚠️ Не удалось оценить запись: ${escapeHtml(error.message || "Попробуй ещё раз.")}`);
  }
}
