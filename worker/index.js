import { startVoiceSession, processVoiceReply, transcribeWithCloudflare, compareSpeechText } from "./voice.js";
import { awardXp } from "./xp.js";
import { recordLearningAttempt } from "./learning.js";
const STATIC_FILES = {"/index.html":"<!doctype html>\n<html lang=\"ru\">\n<head>\n  <meta charset=\"UTF-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\" />\n  <meta name=\"theme-color\" content=\"#246B55\" />\n  <meta name=\"description\" content=\"Ежедневный тренажёр английского: слова, грамматика, произношение и прогресс.\" />\n  <title>Lera English — твой английский каждый день</title>\n  <script src=\"https://telegram.org/js/telegram-web-app.js\"></script>\n  <link rel=\"stylesheet\" href=\"/style.css\" />\n</head>\n<body>\n  <main class=\"app\">\n    <header class=\"top\"><div class=\"brand\"><div class=\"brand-mark\">L</div><div><p class=\"eyebrow\">ENGLISH • EVERY DAY</p><h1 id=\"welcome-name\">Lera English</h1><p class=\"muted\">Маленькие шаги. Большой прогресс.</p></div></div><div class=\"avatar\">🇬🇧</div></header>\n    <nav class=\"bottom-nav\" aria-label=\"Основная навигация\"><a href=\"#home\" class=\"active\"><span class=\"nav-icon\">⌂</span><span>Сегодня</span></a><a href=\"#path-section\"><span class=\"nav-icon\">📚</span><span>Курс</span></a><a href=\"#review-section\"><span class=\"nav-icon\">🔁</span><span>Повторение</span></a><a href=\"#voice\"><span class=\"nav-icon\">🎙</span><span>Практика</span></a><a href=\"#profile\"><span class=\"nav-icon\">◉</span><span>Прогресс</span></a></nav>\n    <section class=\"goal card hero-card\" id=\"home\"><div><p class=\"muted\">ТВОЯ ЦЕЛЬ НА СЕГОДНЯ</p><strong id=\"goal\">10 слов</strong><p id=\"status\" class=\"muted\">Загружаем твой прогресс…</p><button id=\"start-study\" class=\"primary\">Начать занятие</button></div><div class=\"ring\"><span id=\"percent\">0%</span></div></section>\n    <section class=\"stats\" id=\"stats\"><div class=\"card\"><span>📚</span><strong id=\"learned\">0</strong><small>Выучено слов</small></div><div class=\"card\"><span>⭐</span><strong id=\"xp\">0</strong><small>Опыт</small></div><div class=\"card\"><span>🔁</span><strong id=\"due\">0</strong><small>На повторение</small></div><div class=\"card\"><span>🔥</span><strong id=\"streak\">0</strong><small>Дней подряд</small></div></section>\n    <section class=\"card\" id=\"placement-section\"><h2>Входная диагностика</h2><p class=\"muted\">Короткий тест словаря, чтобы выбрать стартовый уровень.</p><button id=\"start-placement\" class=\"primary\">Определить мой уровень</button></section><section class=\"card\" id=\"placement\" hidden><h2>Входной тест</h2><div id=\"placement-body\"></div></section><section class=\"card path-card\" id=\"path-section\"><div class=\"path-head\"><h2>Твой курс</h2><strong id=\"hearts\">❤️ 5</strong></div><div id=\"path\" class=\"path-list\">Загружаем тропу…</div></section>\n    <section class=\"card\" id=\"review-section\"><h2>Повторение</h2><p class=\"muted\">Закрепи слова и выражения, которые пора повторить.</p><div id=\"review-refresh\"></div></section>\n    <section class=\"card\" id=\"path-practice\" hidden><div class=\"path-head\"><h2 id=\"path-practice-title\">Урок</h2><span id=\"practice-count\"></span></div><div id=\"path-practice-body\"></div></section>\n    <section class=\"card settings\" id=\"profile\"><h2>Профиль и настройки</h2><h3>Ежедневная цель</h3><p class=\"muted\">Сколько новых слов учить каждый день?</p><div class=\"goal-control\"><button data-goal=\"5\">5</button><button data-goal=\"10\" class=\"selected\">10</button><button data-goal=\"15\">15</button><button data-goal=\"20\">20</button></div><label class=\"goal-custom-label\">Своя цель (3–100 слов)<input id=\"goal-custom\" type=\"number\" min=\"3\" max=\"100\" value=\"10\"></label><label class=\"reminder-setting\">Напоминать в <input id=\"reminder-time\" type=\"time\" value=\"09:00\"></label><label class=\"reminder-setting\"><input id=\"reminders-enabled\" type=\"checkbox\" checked> Ежедневные напоминания</label><button id=\"save\" class=\"primary\">Сохранить настройки</button><p id=\"notice\" class=\"muted\"></p><a class=\"profile-link\" href=\"#leaderboard-section\">🏆 Открыть рейтинг участников</a></section>\n    \n    <section class=\"card dialogue-card\" id=\"dialogue-section\"><div class=\"path-head\"><h2>💬 Разговорная практика</h2><span class=\"muted\">A1–C1</span></div><p class=\"muted\">Отвечай собеседнику на английском. Получай подсказки, исправляй фразы и проходи короткие реальные сценарии.</p><div id=\"dialogue-list\">Загружаем сценарии…</div><div id=\"dialogue-practice\" hidden><div id=\"dialogue-progress\" class=\"muted\"></div><div id=\"dialogue-turn\"></div><div id=\"dialogue-feedback\"></div></div></section>\n    <section class=\"card voice-card\" id=\"voice\"><h2>🎙️ Голосовой тренажёр</h2><p class=\"muted\">Послушай слово, повтори его вслух и получи оценку распознавания.</p><label class=\"voice-label\" for=\"voice-word\">Слово для тренировки</label><select id=\"voice-word\" class=\"voice-select\"><option value=\"\">Слова для практики загрузятся автоматически</option></select><div class=\"voice-actions\"><button id=\"voice-play\" class=\"answer-button\">🔊 Прослушать</button><button id=\"voice-record\" class=\"primary\">🎙️ Повторить</button></div><p id=\"voice-status\" class=\"muted\" aria-live=\"polite\">Нажми «Прослушать», затем «Повторить».</p><div id=\"voice-result\"></div><p class=\"voice-note\">Оценка показывает, насколько распознанный текст совпал с заданным словом. Она не измеряет фонемы или акцент.</p><a href=\"https://t.me/lera_english_trainer_bot?start=voice\" style=\"display:block;text-align:center;padding:12px;margin-top:12px;border-radius:12px;background:#edf4ee;color:#246b55;text-decoration:none;font-size:13px;font-weight:800\">Оценить произношение голосом в Telegram</a></section>\n    <section class=\"card\" id=\"leaderboard-section\"><h2>Соревнование</h2><p class=\"muted\">Недельный рейтинг появится здесь, когда подключатся другие участники.</p><div id=\"leaderboard\" class=\"muted\">Пока нет участников</div></section>\n    <footer><b>LERА ENGLISH</b><br>Твой ежедневный шаг к свободному английскому 💚</footer>\n  </main>\n  <script type=\"module\" src=\"/app.js\"></script>\n</body>\n</html>","/style.css":":root{font-family:Inter,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;color:#26352d;background:#f3f5ee;font-synthesis:none;scroll-behavior:smooth}*{box-sizing:border-box}body{margin:0;background:linear-gradient(180deg,#eaf1e9 0,#f3f5ee 230px)}.app{max-width:560px;margin:0 auto;padding:20px 16px calc(104px + env(safe-area-inset-bottom))}.top{display:flex;justify-content:space-between;align-items:center;margin:8px 0 18px}.brand{display:flex;align-items:center;gap:12px}.brand-mark{width:48px;height:48px;border-radius:16px;background:#246b55;color:#fff;display:grid;place-items:center;font-size:26px;font-weight:850;box-shadow:0 7px 18px #246b5528}.eyebrow{font-size:10px;letter-spacing:2px;font-weight:800;color:#668074;margin:0 0 5px}h1{font-size:25px;line-height:1.1;margin:0 0 4px;letter-spacing:-.7px}h2{font-size:17px;margin:0 0 8px;letter-spacing:-.2px}.muted{color:#7a8980;font-size:13px;margin:6px 0;line-height:1.45}.avatar{width:48px;height:48px;border-radius:16px;background:#fff;display:grid;place-items:center;font-size:24px;box-shadow:0 5px 18px #1a3b1a0c}.quick-nav{display:flex;gap:8px;overflow:auto;padding:2px 0 14px;scrollbar-width:none}.quick-nav a{white-space:nowrap;text-decoration:none;color:#246b55;background:#ffffffc9;border:1px solid #dfe9df;padding:9px 13px;border-radius:999px;font-size:12px;font-weight:750}.card{background:#fff;border:1px solid #e5ebe3;border-radius:21px;padding:18px;margin-bottom:12px;box-shadow:0 7px 24px #1a3b1a09}.goal{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.hero-card{background:linear-gradient(135deg,#246b55,#347e63);color:white;border:0;box-shadow:0 12px 28px #246b5529}.hero-card .muted{color:#d7e8df}.goal strong{font-size:30px;display:block;margin:7px 0;letter-spacing:-1px}.ring{width:76px;height:76px;flex:none;border-radius:50%;border:7px solid #ffffff42;border-top-color:#f4c95d;display:grid;place-items:center;font-size:13px;font-weight:850;color:#fff}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:12px}.stats .card{padding:12px 8px;display:flex;flex-direction:column;gap:5px;margin:0;border-radius:17px}.stats span{font-size:18px}.stats strong{font-size:20px;color:#246b55}.stats small{font-size:10px;color:#7a8980;line-height:1.2}.primary{border:0;border-radius:13px;background:#f4c95d;color:#26352d;font-size:14px;font-weight:850;padding:13px 15px;width:100%;box-shadow:0 3px 0 #d9ad3f}.hero-card .primary{background:#f4c95d}.settings{margin-bottom:12px}.goal-control{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}.goal-control button{border:1px solid #e1e9e2;border-radius:12px;background:#f8faf6;padding:11px;font-weight:800;color:#35433a}.goal-control button.selected{background:#246b55;border-color:#246b55;color:#fff}.primary:active,.path-start:active,.answer-button:active{transform:translateY(1px)}footer{text-align:center;color:#839087;font-size:11px;padding:22px 10px;line-height:1.7}footer b{letter-spacing:2px;color:#246b55}#notice{min-height:16px}.path-card{margin-bottom:12px}.path-head{display:flex;align-items:center;justify-content:space-between}.path-list{margin-top:12px}.path-unit{border:1px solid #e7ede6;border-radius:16px;padding:13px;margin:9px 0;background:#fbfcfa}.path-unit.locked{opacity:.52}.path-unit p{font-size:12px;color:#77827b;margin:7px 0;line-height:1.5}.path-start,.answer-button{border:0;border-radius:12px;background:#246b55;color:white;padding:11px 14px;font-weight:800;font-size:13px}.path-start:disabled{background:#b6c0b8}.legendary-start{background:#f4c95d;color:#302b1f;margin-left:5px}.practice-prompt{font-size:18px;font-weight:800;margin:18px 0;color:#26352d}.practice-input{width:100%;padding:14px;border:1px solid #dfe7e0;border-radius:12px;font-size:16px;margin:8px 0}.answer-options{display:grid;gap:8px}.answer-options button{padding:13px;border:1px solid #dfe7e0;background:#fbfcfa;border-radius:12px;text-align:left;color:#26352d;font-weight:650}.feedback{padding:13px;background:#edf5ee;border-radius:13px;margin:12px 0;line-height:1.5}.feedback.bad{background:#fff1ef}.reminder-setting{display:flex;align-items:center;gap:10px;font-size:13px;color:#526057;margin:12px 0}.reminder-setting input[type=time]{border:1px solid #dfe7e0;border-radius:10px;padding:8px;font:inherit}.reminder-setting input[type=checkbox]{width:18px;height:18px;accent-color:#246b55}.knowledge-search{display:flex;gap:8px;align-items:center}.knowledge-search input{min-width:0;flex:1;padding:12px;border:1px solid #dfe7e0;border-radius:12px;font:inherit}.knowledge-result{padding:12px 0;border-bottom:1px solid #e8eee9}.knowledge-result p{white-space:pre-wrap;line-height:1.5}details{padding:11px 0;border-bottom:1px solid #edf0ec}summary{font-weight:700;color:#35433a;cursor:pointer}button{cursor:pointer}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #f4c95d;outline-offset:2px}@media(max-width:390px){.app{padding-left:12px;padding-right:12px}.stats{gap:6px}.stats .card{padding:10px 6px}.stats strong{font-size:18px}.stats small{font-size:9px}}\n:root{--green:#246b55;--paper:#f3f5ee;--gold:#f4c95d}\nbody{background:linear-gradient(180deg,#eaf1e9 0,#f3f5ee 240px);padding-bottom:84px}\n.app{max-width:620px;padding-top:18px}\n.brand{display:flex;align-items:center;gap:12px}.brand-mark{width:48px;height:48px;border-radius:16px;background:#246b55;color:white;display:grid;place-items:center;font-size:26px;font-weight:900;box-shadow:0 7px 18px #246b5528}\n.eyebrow{font-size:10px;letter-spacing:2px;font-weight:800;color:#668074;margin:0 0 5px}\n.bottom-nav{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom));z-index:50;display:flex;gap:4px;overflow-x:auto;width:min(528px,calc(100% - 24px));padding:8px;margin:0;background:#f3f5eeeF;border:1px solid #e0e9df;border-radius:16px;backdrop-filter:blur(12px);scrollbar-width:none;box-shadow:0 8px 28px #1a3b1a20}\n.bottom-nav a{flex:1;min-width:max-content;text-align:center;text-decoration:none;color:#456253;font-size:12px;font-weight:800;padding:10px 12px;border-radius:11px}\n.bottom-nav a.active{background:#246b55;color:white}\n.hero-card{background:linear-gradient(135deg,#246b55,#347e63);color:white;border:0;box-shadow:0 12px 28px #246b5529}.hero-card .muted{color:#d7e8df}.hero-card strong{font-size:30px}\n.card{border-radius:20px;box-shadow:0 7px 24px #1a3b1a09}\n.voice-card{border:1px solid #dce8dd;background:linear-gradient(180deg,#fff,#f8fbf7)}\n.voice-label{display:block;font-size:12px;font-weight:800;color:#52675a;margin:12px 0 7px}\n.voice-select{width:100%;padding:13px;border:1px solid #dce6dc;border-radius:13px;background:#fff;color:#26352d;font:inherit}\n.voice-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:12px 0}\n.voice-actions button{min-height:48px}\n.voice-note{font-size:11px;line-height:1.5;color:#8a958c;margin-top:12px}\n.voice-score{font-size:28px;font-weight:900;color:#246b55}.voice-result{padding:14px;background:#edf5ee;border-radius:14px;margin-top:10px}.voice-result.low{background:#fff2ee}.voice-result small{display:block;color:#6d7a70;margin-top:5px}\n.goal-control button.selected{background:#246b55;color:white}\n@media(max-width:420px){.bottom-nav{gap:2px}.bottom-nav a{font-size:11px;padding:9px 10px}.app{padding-left:12px;padding-right:12px}}\n\n.bottom-nav{position:fixed;top:auto;bottom:calc(8px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(590px,calc(100% - 24px));margin:0;box-shadow:0 10px 32px #1a3b1a25;border-color:#dbe5dc}\n.app{padding-bottom:105px}\n.goal-custom-label{display:block;font-size:12px;font-weight:750;color:#52675a;margin:12px 0}\n.goal-custom-label input{display:block;width:100%;margin-top:7px;padding:12px;border:1px solid #dfe7e0;border-radius:12px;font:inherit;color:#26352d;background:#fbfcfa}\n\n.more-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.more-links a{padding:9px 11px;background:#edf4ee;border-radius:10px;text-decoration:none;color:#246b55;font-size:12px;font-weight:800}\n.bottom-nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;padding:7px 5px;background:#fff}.bottom-nav a{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:7px 2px;font-size:10px;line-height:1.15;border-radius:12px}.bottom-nav a .nav-icon{font-size:19px;line-height:1.1}.bottom-nav a.active{background:#246b55;color:#fff}.profile-link{display:block;text-align:center;padding:12px;margin-top:12px;border-radius:12px;background:#edf4ee;color:#246b55;text-decoration:none;font-size:13px;font-weight:800}.bottom-nav a span{white-space:nowrap}@media(max-width:360px){.bottom-nav a{font-size:9px}.bottom-nav a .nav-icon{font-size:17px}}\n\n.grammar-lesson{background:#f3f7f1;border:1px solid #dfe9df;border-radius:14px;padding:12px;margin:10px 0 14px}.grammar-lesson summary{font-weight:850;color:#246b55}.grammar-lesson article{padding:9px 0;border-top:1px solid #e0e9df}.grammar-lesson article p{font-size:13px;line-height:1.5;margin:7px 0}.grammar-lesson article small{color:#718078}\n\n.dialogue-scenario{border:1px solid #e3ebe2;border-radius:15px;padding:13px;margin:10px 0;background:#fbfcfa}.dialogue-meta{display:flex;justify-content:space-between;color:#246b55;font-size:12px;font-weight:800}.dialogue-scenario h3{margin:8px 0 5px;font-size:15px}.dialogue-scenario p{font-size:12px;line-height:1.45;color:#68776d;margin:5px 0}.dialogue-scenario small{display:block;color:#849087;margin:6px 0 10px}.dialogue-scenario button{width:100%}.dialogue-bubble{background:#edf4ee;border-radius:15px 15px 15px 4px;padding:13px;margin:12px 0}.dialogue-bubble b{font-size:11px;color:#246b55}.dialogue-bubble p{margin:6px 0 0;font-size:16px;line-height:1.5;color:#26352d}.dialogue-task{font-weight:750;font-size:13px;line-height:1.45;margin:12px 0}.dialogue-hint{background:#f7f8f4;border-radius:10px;padding:9px}\n\n.dialogue-voice-actions{display:grid;gap:4px;margin:8px 0 12px}.dialogue-voice-actions .answer-button{width:100%;min-height:44px}.dialogue-voice-actions .muted{margin:2px 0 8px}\n","/app.js":"const tg = window.Telegram?.WebApp;\ntg?.ready();\ntg?.expand();\nconst initData = tg?.initData || \"\";\nconst headers = { \"content-type\": \"application/json\", authorization: initData ? `tma ${initData}` : \"\" };\nconst $ = id => document.getElementById(id);\nlet selectedGoal = 10;\nconst setGoal = value => {\n  selectedGoal = value;\n  document.querySelectorAll(\"[data-goal]\").forEach(button => button.classList.toggle(\"selected\", Number(button.dataset.goal) === value));\n  if ($(\"goal-custom\")) $(\"goal-custom\").value = value;\n};\ndocument.querySelectorAll(\"[data-goal]\").forEach(button => button.addEventListener(\"click\", () => setGoal(Number(button.dataset.goal))));\n$(\"goal-custom\")?.addEventListener(\"change\",()=>{const n=Number($(\"goal-custom\").value);if(Number.isInteger(n)&&n>=3&&n<=100)setGoal(n);else $(\"notice\").textContent=\"Укажи число от 3 до 100.\";});\nasync function load() {\n  if (!initData) { $(\"status\").textContent = \"Открой приложение через Telegram-бота.\"; return; }\n  const response = await fetch(\"/api/bootstrap\", { headers });\n  if (!response.ok) { $(\"status\").textContent = \"Не удалось загрузить профиль.\"; return; }\n  const data = await response.json();\n  $(\"welcome-name\").textContent = \"Привет, \" + (data.user.display_name || \"друг\") + \"!\";\n  $(\"goal\").textContent = `${data.user.daily_word_goal} слов`;\n  $(\"learned\").textContent = data.stats.learned;\n  $(\"xp\").textContent = data.stats.xp;\n  $(\"due\").textContent = data.stats.due;\n  $(\"streak\").textContent = data.stats.streak || 0;\n  const dailyDone=data.daily?.completed||0, dailyTarget=data.daily?.target||data.user.daily_word_goal;\n  $(\"percent\").textContent=Math.min(100,Math.round(dailyDone/Math.max(1,dailyTarget)*100))+\"%\";\n  $(\"status\").textContent=\"Сегодня \"+dailyDone+\" из \"+dailyTarget+\" слов. Продолжай в своём темпе.\";\n  setGoal(data.user.daily_word_goal);\n  $(\"reminder-time\").value=data.user.reminder_time||\"09:00\";\n  $(\"reminders-enabled\").checked=Number(data.user.reminder_enabled)!==0;\n  const board = await fetch(\"/api/leaderboard\", { headers });\n  if (board.ok) {\n    const result = await board.json();\n    $(\"leaderboard\").innerHTML = result.leaderboard.length ? result.leaderboard.map((row,i)=>`<p>${i+1}. ${escapeHtml(row.display_name)} — ${row.xp} XP</p>`).join(\"\") : \"Пока нет участников\";\n  }\n  $(\"start-placement\").onclick=()=>startPlacement(headers);\n  loadDialogues(headers).catch(()=>{$(\"dialogue-list\").textContent=\"Не удалось загрузить разговорные сценарии.\";});\n  const dailyWordsResponse = await fetch(\"/api/daily-words\", { headers });\n  if (dailyWordsResponse.ok) {\n    const dailyWordsData = await dailyWordsResponse.json();\n    const voiceSelect = $(\"voice-word\");\n    if (voiceSelect) voiceSelect.innerHTML = (dailyWordsData.words || []).map(word =>\n      \"<option value=\\\"\" + word.id + \"\\\" data-word=\\\"\" + escapeHtml(word.word) + \"\\\">\" +\n      escapeHtml(word.word) + \" — \" + escapeHtml(word.translation) + \"</option>\"\n    ).join(\"\") || \"<option value=\\\"\\\">Пока нет новых слов для практики</option>\";\n  }\n  const pathResponse = await fetch(\"/api/path\", { headers });\n  if(pathResponse.ok){\n    const pd=await pathResponse.json();\n    const firstUnlocked=(pd.sections||[]).flatMap(x=>x.steps||[]).find(x=>x.unlocked&&!x.completed);\n    $(\"start-study\").onclick=()=>{if(firstUnlocked)startPathLesson(Number(firstUnlocked.id),headers);else document.querySelector(\"#path-section\").scrollIntoView({behavior:\"smooth\"});};\n    $(\"hearts\").textContent=\"❤️ \"+pd.hearts;\n    $(\"review-refresh\").innerHTML=pd.review?.due_count>0&&pd.review?.lesson_id?\"<button id=daily-refresh class=answer-button>🔁 Начать повторение · \"+pd.review.due_count+\" слов</button>\":\"<p class=muted>🎉 На сегодня повторение закончено. Новые слова появятся здесь, когда придёт время их закрепить.</p>\";\n    if(pd.review?.due_count>0&&pd.review?.lesson_id)$(\"daily-refresh\").onclick=()=>startPathLesson(Number(pd.review.lesson_id),headers);\n    $(\"path\").innerHTML=(pd.sections||[]).map(section=>\"<h3>\"+escapeHtml(section.title)+\" · \"+escapeHtml(section.level)+\"</h3>\"+section.steps.map(step=>\"<div class='path-unit \"+(step.unlocked?\"\":\"locked\")+\"'><b>\"+(step.completed?\"🏆\":step.unlocked?\"⭐\":\"🔒\")+\" \"+step.unit_number+\". \"+escapeHtml(step.title)+\"</b><p>\"+step.learned+\"/\"+step.word_count+\" слов · \"+(step.grammar_count||0)+\" грамматических тем\"+\"</p><button class='path-start' data-start='\"+step.id+\"' \"+(step.unlocked?\"\":\"disabled\")+\">Начать урок</button><button class='path-start legendary-start' data-legendary='\"+step.id+\"' \"+(step.completed?\"\":\"disabled\")+\">🏆 Легендарный · 40 XP</button></div>\").join(\"\")).join(\"\");\n    document.querySelectorAll(\"[data-start]\").forEach(b=>b.addEventListener(\"click\",()=>startPathLesson(Number(b.dataset.start),headers)));\n    document.querySelectorAll(\"[data-legendary]\").forEach(b=>b.addEventListener(\"click\",()=>startPathLesson(Number(b.dataset.legendary),headers,\"legendary\")));\n  }\n\n}\nlet activeDialogue=null;\nasync function loadDialogues(headers){\n const r=await fetch(\"/api/dialogues\",{headers}),d=await r.json();if(!r.ok)throw new Error(d.error||\"Dialogues unavailable\");\n $(\"dialogue-list\").innerHTML=(d.scenarios||[]).map(x=>\"<div class='dialogue-scenario'><div class='dialogue-meta'><b>\"+escapeHtml(x.cefr_level)+\"</b><span>\"+x.turn_count+\" реплики</span></div><h3>\"+escapeHtml(x.title_ru)+\"</h3><p>\"+escapeHtml(x.description)+\"</p><small>\"+escapeHtml(x.goal)+\"</small><button class='answer-button' data-dialogue='\"+escapeHtml(x.scenario_key)+\"'>Начать разговор</button></div>\").join(\"\")||\"Пока нет сценариев.\";\n $(\"dialogue-list\").querySelectorAll(\"[data-dialogue]\").forEach(b=>b.onclick=()=>startDialogue(b.dataset.dialogue,headers));\n}\nasync function startDialogue(key,headers){\n const list=$(\"dialogue-list\"),panel=$(\"dialogue-practice\");list.hidden=true;panel.hidden=false;$(\"dialogue-turn\").textContent=\"Готовим диалог…\";$(\"dialogue-feedback\").innerHTML=\"\";\n const r=await fetch(\"/api/dialogue/start\",{method:\"POST\",headers,body:JSON.stringify({scenario_key:key})}),d=await r.json();\n if(!r.ok){$(\"dialogue-turn\").textContent=d.error||\"Не удалось начать диалог.\";list.hidden=false;panel.hidden=true;return;}\n activeDialogue={id:d.session_id,headers,scenario:d.scenario,turn:d.turn,total:d.total,position:d.position};$(\"dialogue-progress\").textContent=d.scenario.cefr_level+\" · \"+d.scenario.title_ru+\" · \"+d.position+\"/\"+d.total;renderDialogueTurn();\n}\nlet activeDialogueRecorder=null;\nlet activeDialogueStream=null;\nlet dialogueAudioChunks=[];\nasync function toggleDialogueRecording(){\n const button=$(\"dialogue-record\"),status=$(\"dialogue-voice-status\"),s=activeDialogue;\n if(activeDialogueRecorder&&activeDialogueRecorder.state===\"recording\"){activeDialogueRecorder.stop();return;}\n if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent=\"Запись не поддерживается этим браузером. Попробуй обновить Safari или Chrome.\";return;}\n button.disabled=true;status.textContent=\"Запрашиваем доступ к микрофону…\";\n try{\n  activeDialogueStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});\n  const mime=[\"audio/webm;codecs=opus\",\"audio/ogg;codecs=opus\",\"audio/mp4\"].find(type=>MediaRecorder.isTypeSupported(type));\n  activeDialogueRecorder=mime?new MediaRecorder(activeDialogueStream,{mimeType:mime}):new MediaRecorder(activeDialogueStream);\n  dialogueAudioChunks=[];\n  activeDialogueRecorder.ondataavailable=e=>{if(e.data&&e.data.size)dialogueAudioChunks.push(e.data);};\n  activeDialogueRecorder.onerror=()=>{status.textContent=\"Ошибка записи. Попробуй ещё раз.\";};\n  activeDialogueRecorder.onstop=async()=>{\n   const blob=new Blob(dialogueAudioChunks,{type:activeDialogueRecorder?.mimeType||\"audio/webm\"});\n   activeDialogueStream?.getTracks().forEach(track=>track.stop());activeDialogueStream=null;\n   activeDialogueRecorder=null;dialogueAudioChunks=[];\n   button.disabled=true;button.textContent=\"⏳ Распознаём…\";status.textContent=\"Отправляем запись на распознавание английской речи…\";\n   try{\n    if(blob.size<100)throw new Error(\"Запись слишком короткая. Попробуй ещё раз.\");\n    if(blob.size>10*1024*1024)throw new Error(\"Запись больше 10 МБ. Запиши ответ короче.\");\n    const form=new FormData();form.append(\"session_id\",s.id);form.append(\"audio\",blob,\"dialogue-answer.\"+(blob.type.includes(\"ogg\")?\"ogg\":blob.type.includes(\"mp4\")?\"m4a\":\"webm\"));\n    const response=await fetch(\"/api/dialogue/transcribe\",{method:\"POST\",headers:{authorization:s.headers.authorization},body:form});\n    const data=await response.json();if(!response.ok)throw new Error(data.error||(\"HTTP \"+response.status));\n    $(\"dialogue-answer\").value=data.transcript;$(\"dialogue-answer\").focus();\n    status.textContent=\"Распознано: проверь фразу, при необходимости исправь её и нажми «Ответить».\";\n   }catch(error){status.textContent=error.message||\"Не удалось распознать запись.\";}\n   finally{button.disabled=false;button.textContent=\"🎙️ Записать ответ\";}\n  };\n  activeDialogueRecorder.start();button.disabled=false;button.textContent=\"⏹ Остановить запись\";\n  status.textContent=\"Запись идёт… Говори по-английски и нажми «Остановить запись».\";\n }catch(error){\n  activeDialogueStream?.getTracks().forEach(track=>track.stop());activeDialogueStream=null;activeDialogueRecorder=null;\n  button.disabled=false;button.textContent=\"🎙️ Записать ответ\";\n  status.textContent=error.name===\"NotAllowedError\"?\"Разреши доступ к микрофону в настройках браузера или Telegram.\":(error.message||\"Не удалось включить микрофон.\");\n }\n}\nfunction renderDialogueTurn(){\n const s=activeDialogue;if(!s)return;const t=s.turn;\n if(activeDialogueRecorder?.state===\"recording\")activeDialogueRecorder.stop();\n $(\"dialogue-turn\").innerHTML=\"<div class='dialogue-bubble'><b>\"+escapeHtml(t.speaker)+\"</b><p>\"+escapeHtml(t.bot_message)+\"</p></div><p class='dialogue-task'>\"+escapeHtml(t.task_ru)+\"</p><textarea id='dialogue-answer' class='practice-input' rows='3' placeholder='Напиши ответ на английском…'></textarea><div class='dialogue-voice-actions'><button id='dialogue-record' class='answer-button'>🎙️ Записать ответ</button><p id='dialogue-voice-status' class='muted' aria-live='polite'>Можно написать ответ или надиктовать его.</p></div><button id='dialogue-submit' class='primary'>Ответить</button><p class='dialogue-hint muted'>Подсказка: \"+escapeHtml(t.hint)+\"</p>\";\n $(\"dialogue-record\").onclick=toggleDialogueRecording;\n $(\"dialogue-submit\").onclick=answerDialogue;$(\"dialogue-answer\").addEventListener(\"keydown\",e=>{if(e.key===\"Enter\"&&!e.shiftKey){e.preventDefault();answerDialogue();}});\n}\nasync function answerDialogue(){\n const s=activeDialogue,input=$(\"dialogue-answer\"),answer=input.value.trim();if(!answer){input.focus();return;}$(\"dialogue-submit\").disabled=true;\n const r=await fetch(\"/api/dialogue/answer\",{method:\"POST\",headers:s.headers,body:JSON.stringify({session_id:s.id,answer})}),d=await r.json();\n if(!r.ok){$(\"dialogue-feedback\").innerHTML=\"<p class='feedback bad'>\"+escapeHtml(d.error||\"Не удалось проверить ответ.\")+\"</p>\";$(\"dialogue-submit\").disabled=false;return;}\n if(!d.correct){$(\"dialogue-feedback\").innerHTML=\"<div class='feedback bad'>\"+escapeHtml(d.feedback)+\"<br><b>Вариант ответа:</b> \"+escapeHtml(d.expected)+\"<br><small>\"+escapeHtml(d.hint)+\"</small></div>\";input.value=\"\";$(\"dialogue-submit\").disabled=false;input.focus();return;}\n $(\"dialogue-feedback\").innerHTML=\"<div class='feedback'>✓ \"+escapeHtml(d.feedback)+\"</div><button id='dialogue-next' class='answer-button'>\"+(d.done?\"Завершить разговор\":\"Следующая реплика\")+\"</button>\";\n $(\"dialogue-next\").onclick=async()=>{if(d.done){await completeDialogue();return;}s.turn=d.next_turn;s.position=d.position+1;$(\"dialogue-progress\").textContent=s.scenario.cefr_level+\" · \"+s.scenario.title_ru+\" · \"+s.position+\"/\"+s.total;$(\"dialogue-feedback\").innerHTML=\"\";renderDialogueTurn();};\n}\nasync function completeDialogue(){\n const s=activeDialogue;$(\"dialogue-turn\").textContent=\"Сохраняем результат…\";\n const r=await fetch(\"/api/dialogue/complete\",{method:\"POST\",headers:s.headers,body:JSON.stringify({session_id:s.id})}),d=await r.json();\n if(!r.ok){$(\"dialogue-turn\").textContent=d.error||\"Не удалось завершить разговор.\";return;}\n $(\"dialogue-progress\").textContent=\"Разговор завершён\";$(\"dialogue-turn\").innerHTML=\"<div class='feedback'>🏆 Отличная работа! Ты прошёл сценарий \"+escapeHtml(s.scenario.title_ru)+\".<br>Опыт: +\"+(d.xp||0)+\" XP</div><button id='dialogue-again' class='answer-button'>Выбрать другой разговор</button>\";\n $(\"dialogue-feedback\").innerHTML=\"\";$(\"dialogue-again\").onclick=()=>{activeDialogue=null;$(\"dialogue-practice\").hidden=true;$(\"dialogue-list\").hidden=false;};$(\"xp\").textContent=Number($(\"xp\").textContent)+(d.xp||0);\n}\nasync function loadLesson(unit, headers) {\n  const response = await fetch(`/api/lesson?unit=${unit}`, { headers });\n  if (!response.ok) { $(\"lesson-words\").textContent = \"Не удалось загрузить слова.\"; return; }\n  const data = await response.json();\n  const dailyResponse = await fetch(\"/api/daily-words\", { headers });\n  const dailyData = dailyResponse.ok ? await dailyResponse.json() : { words: [], target: 0 };\n  const dailyWords = dailyData.words || [];\n  $(\"lesson-words\").innerHTML = data.words.map(v=>`<p><b>${escapeHtml(v.word)}</b> — ${escapeHtml(v.translation)} <button data-word=\"${escapeHtml(v.word)}\" type=\"button\">🔊</button>  <button data-learn=\"${v.id}\" type=\"button\">Выучил</button>${v.example_sentence ? `<br><small>${escapeHtml(v.example_sentence)}</small>` : \"\"}</p>`).join(\"\") || \"В этом блоке пока нет слов.\";\n  $(\"voice-word\").innerHTML = dailyWords.map(v=>`<option value=\"${v.id}\" data-word=\"${escapeHtml(v.word)}\">${escapeHtml(v.word)} — ${escapeHtml(v.translation)}</option>`).join(\"\") || \"<option value=\\\"\\\">В этом блоке пока нет слов</option>\";\n  document.querySelectorAll(\"[data-voice-pick]\").forEach(b=>b.addEventListener(\"click\",()=>{$(\"voice-word\").value=b.dataset.voicePick;document.querySelector(\"#voice\").scrollIntoView({behavior:\"smooth\"});$(\"voice-status\").textContent=\"Слово выбрано. Сначала прослушай его.\"; }));\n  document.querySelectorAll(\"[data-learn]\").forEach(b=>b.addEventListener(\"click\",async()=>{ const r=await fetch(\"/api/word-progress\",{method:\"POST\",headers,body:JSON.stringify({vocabulary_id:Number(b.dataset.learn),status:\"learned\"})}); if(r.ok){const result=await r.json();b.textContent=result.xp_awarded?\"Выучено ✓\":\"Уже выучено ✓\";b.disabled=true;if(result.xp_awarded){$(\"learned\").textContent=Number($(\"learned\").textContent)+1;$(\"xp\").textContent=Number($(\"xp\").textContent)+result.xp_awarded;}} }));\n  document.querySelectorAll(\"[data-word]\").forEach(b=>b.addEventListener(\"click\",()=>{\n    if (!(\"speechSynthesis\" in window) || !(\"SpeechSynthesisUtterance\" in window)) { $(\"lesson-words\").insertAdjacentText(\"beforeend\",\"\\nОзвучка не поддерживается этим браузером.\"); return; }\n    window.speechSynthesis.cancel();\n    const utterance = new SpeechSynthesisUtterance(b.dataset.word);\n    utterance.lang = \"en-GB\";\n    utterance.rate = 0.85;\n    window.speechSynthesis.speak(utterance);\n  }));\n}\nlet activePlacement=null;\nasync function startPlacement(headers){\n  const area=$(\"placement\"),body=$(\"placement-body\");area.hidden=false;body.textContent=\"Подбираем задания…\";area.scrollIntoView({behavior:\"smooth\"});\n  const r=await fetch(\"/api/placement/start\",{headers});const d=await r.json();if(!r.ok){body.textContent=d.error||\"Не удалось запустить тест.\";return;}\n  activePlacement={id:d.attempt_id,questions:d.questions,index:0,answers:[],headers};renderPlacementQuestion();\n}\nfunction renderPlacementQuestion(){\n  const p=activePlacement,body=$(\"placement-body\");if(!p)return;\n  if(p.index>=p.questions.length){completePlacement();return;}\n  const q=p.questions[p.index];body.innerHTML=\"<p>\"+(p.index+1)+\"/\"+p.questions.length+\"</p><h3>\"+escapeHtml(q.prompt)+\"</h3><div class='answer-options'>\"+q.options.map(o=>\"<button data-placement-answer='\"+escapeHtml(o)+\"'>\"+escapeHtml(o)+\"</button>\").join(\"\")+\"</div>\";\n  body.querySelectorAll(\"[data-placement-answer]\").forEach(b=>b.onclick=()=>{p.answers.push({position:q.position,answer:b.dataset.placementAnswer});p.index++;renderPlacementQuestion();});\n}\nasync function completePlacement(){\n  const p=activePlacement,body=$(\"placement-body\");body.textContent=\"Определяем уровень…\";\n  const r=await fetch(\"/api/placement/complete\",{method:\"POST\",headers:p.headers,body:JSON.stringify({attempt_id:p.id,answers:p.answers})});const d=await r.json();\n  if(!r.ok){body.textContent=d.error||\"Не удалось завершить тест.\";return;}\n  body.innerHTML=\"<div class='feedback'>Твой предварительный уровень: <b>\"+escapeHtml(d.level)+\"</b><br>Тест завершён. Стартовый раздел тропы обновлён.</div><button id='placement-done' class='answer-button'>Перейти к тропе</button>\";\n  $(\"placement-done\").onclick=()=>location.reload();activePlacement=null;\n}\nlet activePathSession=null;\nasync function startPathLesson(id,headers,mode=\"core\"){\n  const box=$(\"path-practice\"),body=$(\"path-practice-body\");box.hidden=false;body.textContent=\"Создаём урок…\";box.scrollIntoView({behavior:\"smooth\"});\n  const r=await fetch(\"/api/session/start\",{method:\"POST\",headers,body:JSON.stringify({lesson_id:id,mode})});const d=await r.json();if(!r.ok){body.textContent=d.error||\"Не удалось начать урок.\";return;}\n  $(\"path-practice-title\").textContent=d.lesson.title;activePathSession={id:d.session_id,questions:d.questions,grammar:d.grammar||[],index:0,wrong:[],retry:false,headers};renderPathQuestion();\n}\nfunction renderPathQuestion(){\n  const s=activePathSession,body=$(\"path-practice-body\");if(!s)return;\n  if(s.index>=s.questions.length){finishPathPass();return;}\n  const q=s.questions[s.index];q.startedAt=Date.now();let html=\"<p class='practice-prompt'>\"+escapeHtml(q.prompt)+\"</p>\";\n  const grammarHtml=(s.index===0||q.type===\"grammar\")&&s.grammar?.length?\"<details class='grammar-lesson' open><summary>📘 Правило этого урока</summary>\"+s.grammar.map(g=>{let examples=[];try{examples=JSON.parse(g.examples_json||\"[]\");}catch{}return \"<article><b>\"+escapeHtml(g.title)+\"</b><p>\"+escapeHtml(g.explanation||\"\")+\"</p>\"+(g.teaching_note?\"<small>\"+escapeHtml(g.teaching_note)+\"</small>\":\"\")+examples.map(ex=>\"<p><b>\"+escapeHtml(ex.en||\"\")+\"</b><br><small>\"+escapeHtml(ex.ru||\"\")+\"</small></p>\").join(\"\")+\"</article>\";}).join(\"\")+\"</details>\":\"\";\n  if(q.type===\"listen\")html+=\"<button class='answer-button' id='path-speak'>🔊 Прослушать</button>\";\n  if(q.options?.length)html+=\"<div class='answer-options'>\"+q.options.map(o=>\"<button data-option='\"+escapeHtml(o)+\"'>\"+escapeHtml(o)+\"</button>\").join(\"\")+\"</div>\";\n  else html+=\"<input id='path-answer' class='practice-input' placeholder='Твой ответ' autocomplete='off'><button id='path-submit' class='answer-button'>Проверить</button>\";\n  body.innerHTML=grammarHtml+html;$(\"practice-count\").textContent=(s.index+1)+\"/\"+s.questions.length+(s.retry?\" · повтор ошибок\":\"\");\n  const speak=$(\"path-speak\");if(speak)speak.onclick=()=>{if(\"speechSynthesis\" in window){const u=new SpeechSynthesisUtterance(q.speak);u.lang=\"en-GB\";u.rate=.8;speechSynthesis.speak(u);}};\n  body.querySelectorAll(\"[data-option]\").forEach(b=>b.onclick=()=>answerPathQuestion(q,b.dataset.option));\n  const submit=$(\"path-submit\");if(submit)submit.onclick=()=>answerPathQuestion(q,$(\"path-answer\").value);\n  const input=$(\"path-answer\");\n  if(input){\n    input.insertAdjacentHTML(\"afterend\",\"<button id='path-mic' class='answer-button' type='button'>🎙️ Ответить голосом</button>\");\n    input.addEventListener(\"keydown\",e=>{if(e.key===\"Enter\")answerPathQuestion(q,input.value);});\n    $(\"path-mic\").onclick=()=>{\n      const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;\n      if(!Recognition){alert(\"Распознавание речи не поддерживается этим браузером. Можно ввести ответ с клавиатуры.\");return;}\n      const rec=new Recognition();rec.lang=\"en-GB\";rec.interimResults=false;rec.maxAlternatives=3;\n      rec.onresult=e=>{input.value=e.results[0][0].transcript;input.focus();};\n      rec.onerror=()=>alert(\"Не удалось распознать речь. Попробуй ещё раз или введи ответ вручную.\");\n      rec.start();\n    };\n  }\n}\nasync function answerPathQuestion(q,answer){\n  const s=activePathSession,body=$(\"path-practice-body\");body.querySelectorAll(\"button,input\").forEach(x=>x.disabled=true);\n  const r=await fetch(\"/api/session/answer\",{method:\"POST\",headers:s.headers,body:JSON.stringify({session_id:s.id,position:q.position,answer,response_ms:Math.max(0,Date.now()-(q.startedAt||Date.now())),hint_used:false})});const d=await r.json();\n  if(!r.ok){body.insertAdjacentHTML(\"beforeend\",\"<p class='feedback bad'>\"+escapeHtml(d.error||\"Ошибка проверки\")+\"</p>\");return;}\n  if(!d.correct)s.wrong.push(q.position);$(\"hearts\").textContent=\"❤️ \"+d.hearts;\n  body.insertAdjacentHTML(\"beforeend\",\"<div class='feedback \"+(d.correct?\"\":\"bad\")+\"'>\"+escapeHtml(d.feedback)+\"<br><b>\"+escapeHtml(d.expected||\"\")+\"</b> — \"+escapeHtml(d.translation||\"\")+\"</div><button id='path-next' class='answer-button'>Дальше</button>\");\n  $(\"path-next\").onclick=()=>{s.index++;renderPathQuestion();};\n}\nasync function finishPathPass(){\n  const s=activePathSession,body=$(\"path-practice-body\");body.textContent=\"Проверяем результат…\";\n  const r=await fetch(\"/api/session/complete\",{method:\"POST\",headers:s.headers,body:JSON.stringify({session_id:s.id})});const d=await r.json();\n  if(!r.ok){body.textContent=d.error||\"Не удалось завершить урок.\";return;}\n  if(d.retry>0){s.questions=s.questions.filter(q=>s.wrong.includes(q.position));s.wrong=[];s.index=0;s.retry=true;body.innerHTML=\"<p class='feedback'>Возвращаем задания с ошибками. Попробуй ещё раз.</p>\";renderPathQuestion();return;}\n  body.innerHTML=\"<div class='feedback'>\"+(d.passed?\"🏆 Блок пройден!\":\"Урок завершён.\")+\"<br>Результат: \"+d.score+\"/\"+d.total+\"<br>Опыт: +\"+d.xp+\" XP</div><button class='answer-button' onclick='location.reload()'>Вернуться к тропе</button>\";activePathSession=null;\n}\nfunction escapeHtml(value) { return String(value).replace(/[&<>\"']/g, char => ({ \"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\" }[char])); }\n$(\"save\").addEventListener(\"click\", async () => {\n  const response = await fetch(\"/api/settings\", { method:\"POST\", headers, body:JSON.stringify({ daily_word_goal:selectedGoal, reminder_time:$(\"reminder-time\").value, reminder_enabled:$(\"reminders-enabled\").checked }) });\n  $(\"notice\").textContent = response.ok ? \"Цель сохранена ✓\" : \"Не удалось сохранить. Открой приложение из Telegram.\";\n  if (response.ok) $(\"goal\").textContent = `${selectedGoal} слов`;\n});\n\nfunction currentVoiceTarget(){\n  const select=$(\"voice-word\"),opt=select?.selectedOptions?.[0];\n  return {id:Number(select?.value||0),word:opt?.dataset?.word||\"\"};\n}\nfunction speakVoiceTarget(){\n  const {word}=currentVoiceTarget();\n  if(!word){$(\"voice-status\").textContent=\"Сначала выбери учебный блок и слово.\";return;}\n  if(!(\"speechSynthesis\" in window)){ $(\"voice-status\").textContent=\"Озвучка не поддерживается этим браузером.\";return; }\n  window.speechSynthesis.cancel();\n  const u=new SpeechSynthesisUtterance(word);u.lang=\"en-GB\";u.rate=.78;\n  const voices=window.speechSynthesis.getVoices();\n  const voice=voices.find(v=>/^en-GB/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang));\n  if(voice)u.voice=voice;\n  u.onstart=()=>{$(\"voice-status\").textContent=\"Слушай внимательно. Затем нажми «Повторить».\";};\n  u.onerror=()=>{$(\"voice-status\").textContent=\"Не удалось воспроизвести звук. Проверь настройки звука.\"};\n  window.speechSynthesis.speak(u);\n}\nlet activeVoiceRecorder = null;\nlet activeVoiceStream = null;\nasync function recordVoiceTarget(){\n  const {id,word}=currentVoiceTarget();\n  if(!id||!word){$(\"voice-status\").textContent=\"Сначала выбери слово из урока.\";return;}\n  if(activeVoiceRecorder && activeVoiceRecorder.state===\"recording\"){activeVoiceRecorder.stop();return;}\n  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){\n    $(\"voice-status\").textContent=\"Запись аудио не поддерживается этим браузером. Попробуй обновить Safari.\";return;\n  }\n  $(\"voice-result\").innerHTML=\"\";$(\"voice-status\").textContent=\"Запрашиваем доступ к микрофону…\";\n  try{\n    activeVoiceStream=await navigator.mediaDevices.getUserMedia({audio:true});\n    const mimeCandidates=[\"audio/mp4\",\"audio/webm;codecs=opus\",\"audio/webm\",\"audio/ogg;codecs=opus\"];\n    const mimeType=mimeCandidates.find(type=>MediaRecorder.isTypeSupported?.(type));\n    const recorder=new MediaRecorder(activeVoiceStream,mimeType?{mimeType}:undefined);\n    activeVoiceRecorder=recorder;const chunks=[];\n    recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};\n    recorder.onerror=()=>{$(\"voice-status\").textContent=\"Ошибка записи. Попробуй ещё раз.\";};\n    recorder.onstop=async()=>{\n      activeVoiceStream?.getTracks().forEach(track=>track.stop());activeVoiceStream=null;activeVoiceRecorder=null;\n      $(\"voice-record\").textContent=\"🎙️ Повторить\";\n      const blob=new Blob(chunks,{type:recorder.mimeType||\"audio/mp4\"});\n      if(!blob.size){$(\"voice-status\").textContent=\"Запись пустая. Попробуй ещё раз.\";return;}\n      $(\"voice-status\").textContent=\"Отправляем запись на распознавание…\";\n      try{\n        const form=new FormData();form.append(\"vocabulary_id\",String(id));\n        const ext=blob.type.includes(\"webm\")?\"webm\":blob.type.includes(\"ogg\")?\"ogg\":\"m4a\";\n        form.append(\"audio\",blob,\"pronunciation.\"+ext);\n        const response=await fetch(\"/api/voice/attempt\",{method:\"POST\",headers:{authorization:headers.authorization},body:form});\n        const data=await response.json();if(!response.ok)throw new Error(data.error||(\"HTTP \"+response.status));\n        const good=data.score>=95;\n        $(\"voice-result\").innerHTML=\"<div class='voice-result \"+(good?\"\":\"low\")+\"'><div class='voice-score'>\"+data.score+\"%</div><b>\"+(good?\"Речь распознана!\":\"Попробуй ещё раз\")+\"</b><p>Система услышала: <b>\"+escapeHtml(data.transcript)+\"</b></p><p>Нужно произнести: <b>\"+escapeHtml(data.expected)+\"</b></p><small>\"+escapeHtml(data.feedback)+\"</small><small>Метод: распознавание речи Whisper и сравнение текста. Фонемы, акцент и интонация не оцениваются.</small></div>\";\n        $(\"voice-status\").textContent=\"Запись проверена и сохранена в прогрессе.\";\n      }catch(error){$(\"voice-status\").textContent=error.message||\"Не удалось проверить запись.\";}\n    };\n    recorder.start();$(\"voice-record\").textContent=\"⏹ Остановить запись\";\n    $(\"voice-status\").textContent=\"Запись идёт… Произнеси слово и нажми «Остановить запись».\";\n    window.setTimeout(()=>{if(recorder.state===\"recording\")recorder.stop();},7000);\n  }catch(error){\n    activeVoiceStream?.getTracks().forEach(track=>track.stop());activeVoiceStream=null;activeVoiceRecorder=null;\n    $(\"voice-record\").textContent=\"🎙️ Повторить\";\n    $(\"voice-status\").textContent=error.name===\"NotAllowedError\"?\"Разреши доступ к микрофону в настройках Safari.\":(error.message||\"Не удалось включить микрофон.\");\n  }\n}\n$(\"voice-play\")?.addEventListener(\"click\",speakVoiceTarget);\n$(\"voice-record\")?.addEventListener(\"click\",recordVoiceTarget);\n\n// Переключение между самостоятельными экранами приложения.\nconst appPages = {\n  home: [\"home\", \"stats\", \"placement-section\", \"placement\"],\n  \"path-section\": [\"path-section\", \"path-practice\"],\n  \"review-section\": [\"review-section\"],\n  voice: [\"dialogue-section\", \"voice\"],\n  profile: [\"stats\", \"profile\", \"leaderboard-section\"]\n};\nfunction showAppPage(page) {\n  const visible = new Set(appPages[page] || appPages.home);\n  document.querySelectorAll(\"main.app > section, main.app > .stats\").forEach(section => {\n    section.hidden = !visible.has(section.id);\n  });\n  document.querySelectorAll(\".bottom-nav a\").forEach(link => {\n    const active = link.getAttribute(\"href\") === \"#\" + page;\n    link.classList.toggle(\"active\", active);\n    if (active) link.setAttribute(\"aria-current\", \"page\");\n    else link.removeAttribute(\"aria-current\");\n  });\n  window.scrollTo({ top: 0, behavior: \"auto\" });\n}\ndocument.querySelectorAll(\".bottom-nav a\").forEach(link => link.addEventListener(\"click\", event => {\n  event.preventDefault();\n  showAppPage(link.getAttribute(\"href\").slice(1));\n}));\nconst leaderboardLink = document.querySelector(\".profile-link\");\nif (leaderboardLink) leaderboardLink.addEventListener(\"click\", event => {\n  event.preventDefault();\n  showAppPage(\"profile\");\n  $(\"leaderboard-section\")?.scrollIntoView({ behavior: \"smooth\", block: \"start\" });\n});\nshowAppPage(\"home\");\nload().catch(() => { $(\"status\").textContent = \"Ошибка соединения с сервером.\"; });"};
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

async function handleWebhook(request, env) {
  if (env.TELEGRAM_WEBHOOK_SECRET && request.headers.get("x-telegram-bot-api-secret-token") !== env.TELEGRAM_WEBHOOK_SECRET) return json({ error: "Unauthorized" }, 401);
  const update = await request.json();
  const callback = update.callback_query;
  if (callback?.id) await telegram("answerCallbackQuery", env.TELEGRAM_BOT_TOKEN, { callback_query_id: callback.id });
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
  const user = await ensureUser(env.DB, message.from);
  if (message.voice) {
    await processVoiceReply(env, message, user);
    return json({ ok: true });
  }
  const rawText = (message.text || "").trim();
  const text = keyboardCommands[rawText] || rawText;
  if (text.startsWith("/start")) {
    const keyboard = {
      keyboard: [
        [{ text: "📚 Учиться" }, { text: "🎙️ Голос" }],
        [{ text: "📊 Прогресс" }, { text: "🎯 Цель" }],
        [{ text: "🏆 Рейтинг" }, { text: "❓ Помощь" }]
      ],
      resize_keyboard: true,
      is_persistent: true,
      input_field_placeholder: "Выбери раздел Lera English"
    };
    await telegram("setMyCommands", env.TELEGRAM_BOT_TOKEN, { commands: [{command:"start",description:"Открыть главное меню"},{command:"study",description:"Продолжить обучение"},{command:"voice",description:"Голосовая практика"},{command:"goal",description:"Изменить дневную цель"},{command:"progress",description:"Посмотреть прогресс"},{command:"leaderboard",description:"Рейтинг участников"},{command:"help",description:"Помощь"}] });
    await telegram("setMyDescription", env.TELEGRAM_BOT_TOKEN, { description:"Lera English — твой личный тренажёр английского. Учись каждый день: слова, грамматика, произношение, тесты, уровни и соревнование с другими участниками. Выбери свою цель и двигайся к свободному английскому небольшими шагами." });
    await telegram("setMyShortDescription", env.TELEGRAM_BOT_TOKEN, { short_description:"Английский каждый день: слова, произношение, грамматика и личный прогресс." });
    await telegram("setChatMenuButton", env.TELEGRAM_BOT_TOKEN, { chat_id: message.chat.id, menu_button:{type:"default"} });
    await sendMessage(env, message.chat.id, `Привет, ${user.display_name}! 👋

Добро пожаловать в <b>Lera English</b> — твой личный тренажёр английского.

🎯 Твоя цель: <b>${user.daily_word_goal} слов в день</b>.
📚 Учись на коротких уроках и закрепляй слова повторением.
🎧 Слушай произношение и тренируй ответы голосом.
🏆 Зарабатывай XP, открывай уровни и соревнуйся с другими.

Начни с определения уровня или сразу открой свой учебный путь.

Выбирай, как удобнее заниматься: прямо в Telegram с помощью кнопок или в приложении — основные функции доступны в обоих форматах.`, keyboard);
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
    await sendMessage(env, message.chat.id, `📚 Выучено слов: ${row?.learned || 0}\n⭐ Опыт: ${xp?.xp || 0}\n🎯 Цель в день: ${user.daily_word_goal}`);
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
    const lesson = await getNextCourseLesson(env.DB,user);
    if(!lesson){
      await sendMessage(env,message.chat.id,"🎉 Ты прошёл доступный курс! Повтори слова или проверь свой уровень.");
    } else {
      const limit=Math.min(Number(user.daily_word_goal)||10,20);
      const rows=await env.DB.prepare(`SELECT v.id,v.word,v.translation,v.transcription,v.example_sentence
        FROM lesson_words lw JOIN vocabulary v ON v.id=lw.vocabulary_id
        LEFT JOIN user_word_progress p ON p.vocabulary_id=v.id AND p.user_id=?
        WHERE lw.lesson_id=? AND (p.vocabulary_id IS NULL OR p.status='new')
        ORDER BY lw.sort_order,v.id LIMIT ?`).bind(user.id,lesson.id,limit).all();
      if(!rows.results?.length){
        await sendMessage(env,message.chat.id,"В уроке «"+escapeTelegramHtml(lesson.title)+"» новые слова уже отмечены. Открой вкладку «Курс» и заверши проверку урока.");
      } else {
        await env.DB.batch(rows.results.map(v=>env.DB.prepare("INSERT OR IGNORE INTO user_word_progress(user_id,vocabulary_id,status) VALUES(?,?,'new')").bind(user.id,v.id)));
        const body=rows.results.map((v,i)=>`${i+1}. <b>${escapeTelegramHtml(v.word)}</b> — ${escapeTelegramHtml(v.translation)}${v.transcription ? " ["+escapeTelegramHtml(v.transcription)+"]" : ""}${v.example_sentence ? "\n<i>"+escapeTelegramHtml(v.example_sentence)+"</i>" : ""}`).join("\n\n");
        await sendMessage(env,message.chat.id,"📚 <b>"+escapeTelegramHtml(lesson.title)+"</b>\n\n"+body+"\n\nПовторяй вслух и заверши урок в разделе «Курс».");
      }
    }
  } else if (text.startsWith("/help")) {
    await sendMessage(env, message.chat.id, "<b>Lera English — обучение английскому</b>\n📚 Учиться — слова и уроки на сегодня\n🎙️ Голос — практика произношения\n📊 Прогресс — выученные слова и XP\n🎯 Цель — настройка ежедневной нагрузки\n🏆 Рейтинг — результаты за 7 дней\n\nГрамматика и новые слова изучаются внутри последовательного курса. Открой Mini App, чтобы продолжить урок.");
  } else {
    await sendMessage(env, message.chat.id, "Не нашёл такую команду. Напиши /help — покажу возможности Lera English.");
  }
  return json({ ok: true });
}

async function getNextCourseLesson(db,user) {
  const levels=["A1","A2","B1","B2","C1"];
  const requested=(user.current_level==="Intermediate"||user.current_level==="B1-B2")?"B1":(levels.includes(user.current_level)?user.current_level:"A1");
  const start=levels.indexOf(requested);
  for(const level of levels.slice(start)){
    const lesson=await db.prepare(`SELECT l.id,l.level,l.unit_number,l.title
      FROM lessons l
      JOIN course_sections section ON section.cefr_level=l.level
      JOIN course_steps step ON step.section_id=section.id AND step.lesson_id=l.id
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
    const bands=[["A1",4],["A2",4],["B1",5],["B2",5],["C1",4]],questions=[];
    for(const [level,count] of bands){
      const rows=await env.DB.prepare("SELECT id,word,translation FROM vocabulary WHERE level=? AND COALESCE(source,'') NOT LIKE 'Повторение%' ORDER BY RANDOM() LIMIT ?").bind(level,count).all();
      for(const w of rows.results||[]){
        let distractors=await env.DB.prepare("SELECT translation FROM vocabulary WHERE level=? AND translation<>? ORDER BY RANDOM() LIMIT 3").bind(level,w.translation).all();
        if((distractors.results||[]).length<3)distractors=await env.DB.prepare("SELECT translation FROM vocabulary WHERE level IN ('A2','B1','B2','C1') AND translation<>? ORDER BY RANDOM() LIMIT 3").bind(w.translation).all();
        const options=[w.translation,...(distractors.results||[]).map(x=>x.translation)].filter((x,i,a)=>a.indexOf(x)===i).sort(()=>Math.random()-.5);
        questions.push({position:questions.length+1,level,prompt:"Выбери перевод слова: "+w.word,options,expected:w.translation,vocabulary_id:w.id});
      }
    }
    const id=crypto.randomUUID();
    await env.DB.prepare("INSERT INTO placement_attempts(id,user_id,questions_json) VALUES(?,?,?)").bind(id,user.id,JSON.stringify(questions)).run();
    return json({attempt_id:id,questions:questions.map(({expected,vocabulary_id,...q})=>q)});
  }
  if(request.method==="POST"&&url.pathname==="/api/placement/complete"){
    const b=await request.json(),id=String(b.attempt_id||""),attempt=await env.DB.prepare("SELECT * FROM placement_attempts WHERE id=? AND user_id=? AND completed_at IS NULL").bind(id,user.id).first();
    if(!attempt)return json({error:"Placement attempt not found"},404);
    const qs=JSON.parse(attempt.questions_json),answers=Array.isArray(b.answers)?b.answers:[],normalize=x=>String(x||"").toLowerCase().trim().replace(/[.,!?;:'"“”]/g,"").replace(/\s+/g," ");
    const score={A1:{correct:0,total:0},A2:{correct:0,total:0},B1:{correct:0,total:0},B2:{correct:0,total:0},C1:{correct:0,total:0}};
    for(const q of qs){const level=q.level==="Intermediate"?"B1":q.level;if(!score[level])continue;score[level].total++;const a=answers.find(x=>Number(x.position)===q.position);if(a&&normalize(a.answer)===normalize(q.expected))score[level].correct++;}
    const pass=(key,min)=>score[key].total>0&&score[key].correct>=min;
    let level="A1";if(pass("A1",3))level="A2";if(pass("A1",3)&&pass("A2",3))level="B1";if(pass("A1",3)&&pass("A2",3)&&pass("B1",3)&&pass("B2",2))level="B2";if(pass("A1",3)&&pass("A2",3)&&pass("B1",3)&&pass("B2",2)&&pass("C1",2))level="C1";
    await env.DB.prepare("UPDATE users SET current_level=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(level,user.id).run();
    await env.DB.prepare("UPDATE placement_attempts SET result_json=?,completed_at=CURRENT_TIMESTAMP WHERE id=?").bind(JSON.stringify({level,score}),id).run();
    return json({ok:true,level,score,message:"Предварительный уровень определён по словарной диагностике. По мере занятий он будет уточняться."});
  }
  if (request.method === "GET" && url.pathname === "/api/path") {
    const startOrder=({A1:1,A2:2,B1:3,Intermediate:3,"B1-B2":3,B2:4,C1:5})[user.current_level]||1;
    const levelOrder="CASE cefr_level WHEN 'A1' THEN 1 WHEN 'A2' THEN 2 WHEN 'B1' THEN 3 WHEN 'B1-B2' THEN 3 WHEN 'B2' THEN 4 WHEN 'C1' THEN 5 ELSE 99 END";
    const sectionRows=await env.DB.prepare("SELECT id,title,cefr_level,sort_order FROM course_sections WHERE cefr_level<>'ARCHIVE' AND "+levelOrder+">=? ORDER BY "+levelOrder).bind(startOrder).all();
    const sections=[];let previousSectionCompleted=true;
    for(const section of sectionRows.results||[]){
      const rows=await env.DB.prepare("SELECT l.id,l.level,l.unit_number,l.title,l.description,COUNT(DISTINCT lw.vocabulary_id) word_count,COUNT(DISTINCT lgt.grammar_topic_id) grammar_count FROM course_steps cs JOIN lessons l ON l.id=cs.lesson_id LEFT JOIN lesson_words lw ON lw.lesson_id=l.id LEFT JOIN lesson_grammar_topics lgt ON lgt.lesson_id=l.id WHERE cs.section_id=? GROUP BY l.id ORDER BY l.sort_order,l.unit_number").bind(section.id).all();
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
    const h=await env.DB.prepare("SELECT hearts FROM user_hearts WHERE user_id=?").bind(user.id).first();
    const streak=await env.DB.prepare("SELECT current_streak,longest_streak FROM user_streaks WHERE user_id=?").bind(user.id).first();
    const review=await env.DB.prepare("SELECT id FROM lessons WHERE level='Review' AND unit_number=1").first();
    const due=await env.DB.prepare("SELECT COUNT(*) n FROM user_word_progress WHERE user_id=? AND next_review_at<=datetime('now')").bind(user.id).first();
    const reviewTotal=await env.DB.prepare("SELECT COUNT(*) n FROM lesson_words WHERE lesson_id=?").bind(review?.id||0).first();
    return json({sections,hearts:h?.hearts??5,streak:streak||{current_streak:0,longest_streak:0},review:{lesson_id:review?.id,due_count:due?.n||0,total:reviewTotal?.n||0}});
  }
  if(request.method==="GET"&&url.pathname==="/api/dialogues"){
    const rows=await env.DB.prepare("SELECT s.scenario_key,s.cefr_level,s.title,s.title_ru,s.description,s.goal,COUNT(t.id) turn_count FROM dialogue_scenarios s JOIN dialogue_turns t ON t.scenario_key=s.scenario_key WHERE s.active=1 GROUP BY s.scenario_key ORDER BY s.sort_order").all();
    return json({scenarios:rows.results||[],current_level:user.current_level||"A1"});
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
    const session=await env.DB.prepare("SELECT * FROM dialogue_sessions WHERE id=? AND user_id=? AND status='active'").bind(sid,user.id).first();
    if(!session)return json({error:"Active conversation not found"},404);
    const turn=await env.DB.prepare("SELECT * FROM dialogue_turns WHERE scenario_key=? AND turn_number=?").bind(session.scenario_key,session.current_turn).first();
    if(!turn)return json({error:"Conversation is already complete"},409);
    const normalize=x=>String(x||"").toLowerCase().trim().replace(/[.,!?;:'"“”’]/g,"").replace(/\s+/g," ");
    const accepted=[turn.expected_answer,...JSON.parse(turn.accepted_answers_json||"[]")];
    const ok=accepted.some(x=>normalize(x)===normalize(answer));
    await env.DB.prepare("INSERT INTO dialogue_attempts(session_id,turn_id,user_answer,is_correct) VALUES(?,?,?,?)").bind(sid,turn.id,answer,ok?1:0).run();
    const skillKey="conversation:"+session.scenario_key;
    await env.DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct) VALUES(?,?,?,?)").bind(user.id,"dialogue:"+sid+":"+turn.id+":"+Date.now(),skillKey,ok?1:0).run();
    await env.DB.prepare("INSERT INTO user_skill_state(user_id,skill_key,strength,attempts,correct,updated_at) VALUES(?,?,?,1,?,CURRENT_TIMESTAMP) ON CONFLICT(user_id,skill_key) DO UPDATE SET strength=MAX(0.05,MIN(0.99,user_skill_state.strength*0.8+?*0.2)),attempts=user_skill_state.attempts+1,correct=user_skill_state.correct+?,updated_at=CURRENT_TIMESTAMP").bind(user.id,skillKey,ok?0.8:0.2,ok?1:0,ok?1:0.2,ok?1:0).run();
    if(!ok)return json({correct:false,expected:turn.expected_answer,hint:turn.hint,feedback:"Попробуй ещё раз. Обрати внимание на подсказку.",position:session.current_turn,total:session.total_turns});
    await env.DB.prepare("UPDATE dialogue_sessions SET current_turn=current_turn+1,correct_answers=correct_answers+1 WHERE id=? AND user_id=? AND current_turn=?").bind(sid,user.id,session.current_turn).run();
    const next=await env.DB.prepare("SELECT id,turn_number,speaker,bot_message,task_ru,hint FROM dialogue_turns WHERE scenario_key=? AND turn_number=?").bind(session.scenario_key,session.current_turn+1).first();
    return json({correct:true,feedback:turn.feedback,position:session.current_turn,total:session.total_turns,done:!next,next_turn:next||null});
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
    await env.DB.prepare("UPDATE user_hearts SET hearts=5,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND hearts=0 AND updated_at<datetime('now','-24 hours')").bind(user.id).run();
    const heart=await env.DB.prepare("SELECT hearts FROM user_hearts WHERE user_id=?").bind(user.id).first();
    if((heart?.hearts??5)<=0)return json({error:"No hearts left. Return to review tomorrow or restore hearts with a practice session."},429);
    const rows=await env.DB.prepare("SELECT v.id,v.word,v.translation,v.example_sentence,v.example_translation,COALESCE(p.repetitions,0) repetitions,COALESCE(p.correct_streak,0) correct_streak,p.next_review_at,p.last_reviewed_at,CASE WHEN p.next_review_at IS NOT NULL AND p.next_review_at<=datetime('now') THEN 1 ELSE 0 END is_due FROM lesson_words lw JOIN vocabulary v ON v.id=lw.vocabulary_id LEFT JOIN user_word_progress p ON p.vocabulary_id=v.id AND p.user_id=? LEFT JOIN user_skill_state us ON us.user_id=? AND us.skill_key='word:'||v.id WHERE lw.lesson_id=? ORDER BY CASE WHEN p.next_review_at IS NOT NULL AND p.next_review_at<=datetime('now') THEN 0 WHEN p.vocabulary_id IS NULL THEN 1 ELSE 2 END,ABS(COALESCE(us.strength,0.75)-0.78),COALESCE(p.repetitions,0),RANDOM() LIMIT 17").bind(user.id,user.id,lid).all();
    if(!rows.results?.length)return json({error:mode==="review"?"В этом уроке пока нет слов, которым пора повторение.":"В этом уроке пока нет слов для упражнения."},400);
    const dueVocabularyRows=mode==="review"?rows.results.filter(w=>Number(w.is_due)===1):rows.results;
    const translations=dueVocabularyRows.map(x=>x.translation);
    const sequence=mode==="legendary"?["translate","cloze","listen"]:mode==="listening"?["listen"]:["recognize","word_bank","translate","cloze","listen"];const vocabularyQuestions=dueVocabularyRows.map((w,i)=>{const type=sequence[i%sequence.length],prompt=type==="recognize"?"Выбери перевод слова: "+w.word:type==="word_bank"?"Напиши английское слово по переводу: "+w.translation:type==="listen"?"Прослушай слово и напиши его: "+w.translation:type==="cloze"&&w.example_sentence?"Вставь пропущенное слово: "+w.example_sentence.split(w.word).join("_____"):"Переведи на английский: "+w.translation;const options=type==="recognize"?[w.translation,...translations.filter(x=>x!==w.translation).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5):null;return {id:w.id,vocabulary_id:w.id,type,prompt,answer:type==="recognize"?w.translation:w.word,options,example:w.example_sentence};});
    const theoryRow=await env.DB.prepare("SELECT lesson_id,level,title,learning_goal,intro,sections_json,examples_json,common_errors_json,takeaway,content_version FROM lesson_theory WHERE lesson_id=?").bind(lid).first();
    const theory=theoryRow?{lesson_id:theoryRow.lesson_id,level:theoryRow.level,title:theoryRow.title,learning_goal:theoryRow.learning_goal,intro:theoryRow.intro,sections:JSON.parse(theoryRow.sections_json||"[]"),examples:JSON.parse(theoryRow.examples_json||"[]"),common_errors:JSON.parse(theoryRow.common_errors_json||"[]"),takeaway:theoryRow.takeaway,content_version:theoryRow.content_version}:null;
    const grammar=mode==="review"&&lesson.level==="Review"?await env.DB.prepare("SELECT DISTINCT gt.id,gt.title,gt.level,gt.explanation,gt.examples_json,NULL teaching_note FROM grammar_topics gt JOIN lesson_grammar_questions gq ON gq.grammar_topic_id=gt.id JOIN user_skill_memory m ON m.user_id=? AND m.skill_key='grammar:'||gt.id WHERE m.next_review_at<=datetime('now') ORDER BY gt.level,gt.title").bind(user.id).all():await env.DB.prepare("SELECT gt.id,gt.title,gt.level,gt.explanation,gt.examples_json,lgt.teaching_note FROM lesson_grammar_topics lgt JOIN grammar_topics gt ON gt.id=lgt.grammar_topic_id WHERE lgt.lesson_id=? ORDER BY lgt.sort_order,gt.id").bind(lid).all();
    const grammarRows=await env.DB.prepare("SELECT gq.id,gq.grammar_topic_id,gq.prompt,gq.options_json,gq.correct_answer,gq.explanation FROM lesson_grammar_questions gq LEFT JOIN user_skill_memory m ON m.user_id=? AND m.skill_key='grammar:'||gq.grammar_topic_id WHERE ((?='review' AND m.next_review_at<=datetime('now') AND (?='Review' OR gq.lesson_id=?)) OR (?<>'review' AND gq.lesson_id=?)) ORDER BY gq.sort_order LIMIT ?").bind(user.id,mode,lesson.level,lid,mode,lid,mode==="review"?10:mode==="core"||mode==="test"?1:0).all();
    const grammarQuestions=(grammarRows.results||[]).map(g=>({id:g.id,vocabulary_id:rows.results[0].id,grammar_question_id:g.id,grammar_topic_id:g.grammar_topic_id,type:"grammar",prompt:g.prompt,answer:g.correct_answer,options:JSON.parse(g.options_json||"[]"),example:null}));
    if(mode==="review"&&!dueVocabularyRows.length&&!(grammarRows.results||[]).length)return json({error:"Пока нет слов или грамматических тем, которым пора повторение."},400);
    const splitAt=mode==="test"?Math.min(7,vocabularyQuestions.length):Math.min(5,vocabularyQuestions.length);const qs=mode==="review"?[...vocabularyQuestions,...grammarQuestions]:mode==="core"||mode==="test"?[...vocabularyQuestions.slice(0,splitAt),...grammarQuestions,...vocabularyQuestions.slice(splitAt)]:vocabularyQuestions;
    const sid=crypto.randomUUID(),types=mode==="legendary"?["translate","cloze","listen"]:["recognize","word_bank","translate","cloze","listen"];
    await env.DB.prepare("INSERT INTO lesson_sessions(id,user_id,lesson_id,step_type,total_questions) VALUES(?,?,?,?,?)").bind(sid,user.id,lid,mode,qs.length).run();
    await env.DB.batch(qs.map((q,i)=>env.DB.prepare("INSERT INTO lesson_session_items(session_id,vocabulary_id,exercise_type,prompt,expected_answer,options_json,position,grammar_question_id) VALUES(?,?,?,?,?,?,?,?)").bind(sid,q.vocabulary_id||q.id,q.type,q.prompt,q.answer,q.options?JSON.stringify(q.options):null,i,q.grammar_question_id||null)));
    return json({session_id:sid,lesson,theory,grammar:grammar.results||[],questions:qs.map((q,i)=>({position:i+1,type:q.type,prompt:q.prompt,options:q.options,example:q.example,speak:q.type==="listen"?q.answer:undefined}))});
  }
  if(request.method==="POST"&&url.pathname==="/api/session/answer"){
    const b=await request.json(),sid=String(b.session_id||""),pos=Number(b.position),answer=String(b.answer||"").trim(),responseMs=Number.isFinite(Number(b.response_ms))?Math.max(0,Math.min(180000,Number(b.response_ms))):null,hintUsed=b.hint_used===true,s=await env.DB.prepare("SELECT * FROM lesson_sessions WHERE id=? AND user_id=?").bind(sid,user.id).first();if(!s)return json({error:"Session not found"},404);
    const it=await env.DB.prepare("SELECT * FROM lesson_session_items WHERE session_id=? AND position=? AND answered=0").bind(sid,pos-1).first();if(!it)return json({error:"Question unavailable"},400);
    const norm=x=>String(x||"").toLowerCase().trim().replace(/[.,!?;:'"“”]/g,"").replace(/\s+/g," "),ok=norm(answer)===norm(it.expected_answer);
    await env.DB.prepare("UPDATE lesson_session_items SET answered=1,is_correct=?,user_answer=? WHERE id=?").bind(ok?1:0,answer,it.id).run();
    await env.DB.prepare("UPDATE lesson_sessions SET correct_answers=correct_answers+? WHERE id=?").bind(ok?1:0,sid).run();
    if(it.grammar_question_id){
      const gq=await env.DB.prepare("SELECT grammar_topic_id,explanation FROM lesson_grammar_questions WHERE id=?").bind(it.grammar_question_id).first();
      if(!ok){const m=JSON.parse(s.mistakes_json||"[]");m.push({grammar_question_id:it.grammar_question_id});await env.DB.prepare("UPDATE lesson_sessions SET mistakes_json=? WHERE id=?").bind(JSON.stringify(m),sid).run();await env.DB.prepare("INSERT OR IGNORE INTO user_hearts(user_id,hearts) VALUES(?,5)").bind(user.id).run();await env.DB.prepare("UPDATE user_hearts SET hearts=MAX(0,hearts-1),updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(user.id).run();}
      const skillKey="grammar:"+gq.grammar_topic_id;
      await env.DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct,response_ms,hint_used) VALUES(?,?,?,?,?,?)").bind(user.id,String(it.id),skillKey,ok?1:0,responseMs,hintUsed?1:0).run();
      await recordLearningAttempt(env.DB,{userId:user.id,skillKey,isCorrect:ok,responseMs,hintUsed});
      await env.DB.prepare("INSERT INTO user_skill_state(user_id,skill_key,strength,attempts,correct,updated_at) VALUES(?,?,?,1,?,CURRENT_TIMESTAMP) ON CONFLICT(user_id,skill_key) DO UPDATE SET strength=MAX(0.05,MIN(0.99,user_skill_state.strength*0.8+?*0.2)),attempts=user_skill_state.attempts+1,correct=user_skill_state.correct+?,updated_at=CURRENT_TIMESTAMP").bind(user.id,skillKey,ok?0.8:0.2,ok?1:0,ok?1:0.2,ok?1:0).run();
      const grammarHearts=await env.DB.prepare("SELECT hearts FROM user_hearts WHERE user_id=?").bind(user.id).first();
      return json({correct:ok,expected:it.expected_answer,translation:gq?.explanation||"Повтори правило и примеры.",example:null,hearts:grammarHearts?.hearts??5,feedback:ok?"Верно!":"Ошибка — вернись к правилу и попробуй снова."});
    }
    if(!ok){const m=JSON.parse(s.mistakes_json||"[]");m.push({vocabulary_id:it.vocabulary_id});await env.DB.prepare("UPDATE lesson_sessions SET mistakes_json=? WHERE id=?").bind(JSON.stringify(m),sid).run();}
    const w=await env.DB.prepare("SELECT translation,example_sentence FROM vocabulary WHERE id=?").bind(it.vocabulary_id).first();
    const prior=await env.DB.prepare("SELECT repetitions,correct_streak FROM user_word_progress WHERE user_id=? AND vocabulary_id=?").bind(user.id,it.vocabulary_id).first();
    if(ok){
      const reps=(prior?.repetitions||0)+1,streak=(prior?.correct_streak||0)+1;
      const halfLifeHours=Math.min(720,Math.pow(2,0.6+0.55*reps+0.25*streak));
      const intervalHours=Math.max(12,Math.round(halfLifeHours*0.415));
      await env.DB.prepare("INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,next_review_at,last_reviewed_at) VALUES(?,?,'learning',?,?,datetime('now','+'||?||' hours'),datetime('now')) ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET status='learning',repetitions=excluded.repetitions,correct_streak=excluded.correct_streak,next_review_at=excluded.next_review_at,last_reviewed_at=CURRENT_TIMESTAMP").bind(user.id,it.vocabulary_id,reps,streak,intervalHours).run();
      await env.DB.prepare("UPDATE user_hearts SET hearts=MIN(5,hearts+0),updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(user.id).run();
    }else{
      await env.DB.prepare("INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,next_review_at,last_reviewed_at) VALUES(?,?,'learning',0,0,datetime('now','+10 minutes'),datetime('now')) ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET correct_streak=0,next_review_at=datetime('now','+10 minutes'),last_reviewed_at=CURRENT_TIMESTAMP").bind(user.id,it.vocabulary_id).run();
      await env.DB.prepare("UPDATE user_hearts SET hearts=MAX(0,hearts-1),updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(user.id).run();
    }
    await env.DB.prepare("INSERT INTO user_exercise_events(user_id,exercise_key,skill_key,is_correct,response_ms,hint_used) VALUES(?,?,?,?,?,?)").bind(user.id,String(it.id),"word:"+it.vocabulary_id,ok?1:0,responseMs,hintUsed?1:0).run();
    await recordLearningAttempt(env.DB,{userId:user.id,skillKey:"word:"+it.vocabulary_id,isCorrect:ok,responseMs,hintUsed});
    await env.DB.prepare("INSERT INTO user_skill_state(user_id,skill_key,strength,attempts,correct,updated_at) VALUES(?,?,?,1,?,CURRENT_TIMESTAMP) ON CONFLICT(user_id,skill_key) DO UPDATE SET strength=MAX(0.05,MIN(0.99,user_skill_state.strength*0.8+?*0.2)),attempts=user_skill_state.attempts+1,correct=user_skill_state.correct+?,updated_at=CURRENT_TIMESTAMP").bind(user.id,"word:"+it.vocabulary_id,ok?0.8:0.2,ok?1:0,ok?1:0.2,ok?1:0).run();
    const hearts=await env.DB.prepare("SELECT hearts FROM user_hearts WHERE user_id=?").bind(user.id).first();
    return json({correct:ok,expected:it.expected_answer,translation:w?.translation,example:w?.example_sentence,hearts:hearts?.hearts??5,feedback:ok?"Верно!":"Ошибка — это слово вернётся в повторение."});
  }
  if(request.method==="POST"&&url.pathname==="/api/session/complete"){
    const b=await request.json(),sid=String(b.session_id||""),s=await env.DB.prepare("SELECT * FROM lesson_sessions WHERE id=? AND user_id=?").bind(sid,user.id).first();if(!s)return json({error:"Session not found"},404);if(s.status==="completed")return json({ok:true,already_completed:true,xp:0,xp_awarded:0});if(s.status!=="active")return json({error:"Session is not active"},409);
    const left=await env.DB.prepare("SELECT COUNT(*) n FROM lesson_session_items WHERE session_id=? AND answered=0").bind(sid).first();if(left?.n)return json({error:"Answer every question first"},400);
    const wrong=await env.DB.prepare("SELECT COUNT(*) n FROM lesson_session_items WHERE session_id=? AND is_correct=0").bind(sid).first();
    if(wrong?.n){
      await env.DB.prepare("UPDATE lesson_session_items SET answered=0,is_correct=NULL,user_answer=NULL WHERE session_id=? AND is_correct=0").bind(sid).run();
      await env.DB.prepare("UPDATE lesson_sessions SET correct_answers=0,total_questions=(SELECT COUNT(*) FROM lesson_session_items WHERE session_id=?) WHERE id=?").bind(sid,sid).run();
      return json({ok:false,retry:wrong.n,score:s.correct_answers,total:s.total_questions,message:"Ошибки возвращены в конец урока. Повтори их, чтобы завершить занятие."});
    }
    const final=await env.DB.prepare("SELECT SUM(CASE WHEN is_correct=1 THEN 1 ELSE 0 END) score,COUNT(*) total FROM lesson_session_items WHERE session_id=?").bind(sid).first();
    const score=final?.score||0,total=final?.total||s.total_questions,passed=score>=Math.ceil(total*.75),xp=passed?(s.step_type==="legendary"?40:s.step_type==="review"||s.step_type==="listening"?10:20):5;
    const completedAt=new Date().toISOString();
    const award=await awardXp(env,{
      awardKey:"lesson:"+sid,userId:user.id,activityType:"lesson_completed",xpDelta:xp,
      metadata:{lesson_id:s.lesson_id,score,total},source:"mini_app",createdAt:completedAt,
      before:[env.DB.prepare("UPDATE lesson_sessions SET status='completed',correct_answers=?,total_questions=?,completed_at=? WHERE id=? AND user_id=? AND status='active'").bind(score,total,completedAt,sid,user.id)],
      guardSql:"EXISTS (SELECT 1 FROM lesson_sessions WHERE id=? AND user_id=? AND status='completed' AND completed_at=?)",
      guardBindings:[sid,user.id,completedAt]
    });
    if(!award.awarded)return json({ok:true,already_completed:true,xp:0,xp_awarded:0});
    if(passed&&(s.step_type==="core"||s.step_type==="test"))await env.DB.prepare("INSERT INTO lesson_tests(lesson_id,user_id,score,total_questions,passed) VALUES(?,?,?,?,?)").bind(s.lesson_id,user.id,score,total,1).run();
    await env.DB.prepare("INSERT INTO user_streaks(user_id,current_streak,longest_streak,last_activity_date) VALUES(?,1,1,date('now')) ON CONFLICT(user_id) DO UPDATE SET current_streak=CASE WHEN user_streaks.last_activity_date=date('now') THEN user_streaks.current_streak WHEN user_streaks.last_activity_date=date('now','-1 day') THEN user_streaks.current_streak+1 ELSE 1 END,longest_streak=MAX(user_streaks.longest_streak,CASE WHEN user_streaks.last_activity_date=date('now') THEN user_streaks.current_streak WHEN user_streaks.last_activity_date=date('now','-1 day') THEN user_streaks.current_streak+1 ELSE 1 END),last_activity_date=date('now')").bind(user.id).run();
    const dailyDate = getUserLocalDate(user, env.DEFAULT_TIMEZONE);
    await env.DB.prepare("INSERT OR IGNORE INTO daily_assignments(user_id,assignment_date,words_target,words_completed) VALUES(?,?,?,0)").bind(user.id,dailyDate,user.daily_word_goal).run();
    await env.DB.prepare("INSERT OR IGNORE INTO daily_word_log(user_id,assignment_date,vocabulary_id) SELECT ?,?,vocabulary_id FROM lesson_session_items WHERE session_id=?").bind(user.id,dailyDate,sid).run();
    await env.DB.prepare("UPDATE daily_assignments SET words_completed=MIN(words_target,(SELECT COUNT(*) FROM daily_word_log WHERE user_id=? AND assignment_date=?)) WHERE user_id=? AND assignment_date=?").bind(user.id,dailyDate,user.id,dailyDate).run();
    return json({ok:true,passed,score,total,xp:award.xp_awarded,xp_awarded:award.xp_awarded});
  }
  if (request.method === "POST" && url.pathname === "/api/word-progress") {
    const body = await request.json();
    const wordId = Number(body.vocabulary_id);
    if (!Number.isInteger(wordId) || wordId < 1 || body.status !== "learned") return json({ error: "Invalid progress update" }, 400);
    const word = await env.DB.prepare("SELECT id FROM vocabulary WHERE id=?").bind(wordId).first();
    if (!word) return json({ error: "Word not found" }, 404);
    const learnedAt=new Date().toISOString();
    const award=await awardXp(env,{
      awardKey:"word-learned:"+user.id+":"+wordId,userId:user.id,activityType:"word_learned",xpDelta:5,
      metadata:{vocabulary_id:wordId},source:"mini_app",createdAt:learnedAt,
      before:[env.DB.prepare("INSERT INTO user_word_progress(user_id,vocabulary_id,status,repetitions,correct_streak,next_review_at,last_reviewed_at) VALUES(?,?,'learned',1,1,datetime('now','+1 day'),?) ON CONFLICT(user_id,vocabulary_id) DO UPDATE SET status='learned',repetitions=user_word_progress.repetitions+1,correct_streak=user_word_progress.correct_streak+1,next_review_at=datetime('now','+1 day'),last_reviewed_at=? WHERE user_word_progress.status<>'learned'").bind(user.id,wordId,learnedAt,learnedAt)],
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
