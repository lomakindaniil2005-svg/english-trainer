const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
const initData = tg?.initData || "";
const isDemo = new URLSearchParams(window.location.search).get("demo") === "1";
const headers = { "content-type": "application/json", authorization: initData ? `tma ${initData}` : "" };

function syncTelegramTheme() {
  const dark = tg?.colorScheme === "dark";
  document.body.classList.toggle("telegram-dark", dark);
  const params = tg?.themeParams || {};
  const root = document.documentElement;
  if (params.bg_color) root.style.setProperty("--telegram-bg", params.bg_color);
  if (params.text_color) root.style.setProperty("--telegram-text", params.text_color);
  if (params.hint_color) root.style.setProperty("--telegram-hint", params.hint_color);
  if (params.secondary_bg_color) root.style.setProperty("--telegram-card", params.secondary_bg_color);
  if (params.button_color) root.style.setProperty("--telegram-accent", params.button_color);
}
syncTelegramTheme();
tg?.onEvent?.("themeChanged", syncTelegramTheme);
tg?.onEvent?.("viewportChanged", () => {
  document.documentElement.style.setProperty("--telegram-viewport-height", (tg.viewportHeight || window.innerHeight) + "px");
});
document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button && !button.disabled) tg?.HapticFeedback?.impactOccurred?.("light");
});
const $ = id => document.getElementById(id);
function updateProgress(done, target) {
  const percent = Math.min(100, Math.round(Number(done || 0) / Math.max(1, Number(target || 0)) * 100));
  $("percent").textContent = percent + "%";
  $("progress-ring")?.style.setProperty("--progress", percent + "%");
  $("progress-ring")?.setAttribute("aria-label", "Выполнено " + done + " из " + target + " слов");
}
let selectedGoal = 10;
const setGoal = value => {
  selectedGoal = value;
  document.querySelectorAll("[data-goal]").forEach(button => button.classList.toggle("selected", Number(button.dataset.goal) === value));
  if ($("goal-custom")) $("goal-custom").value = value;
};
document.querySelectorAll("[data-goal]").forEach(button => button.addEventListener("click", () => setGoal(Number(button.dataset.goal))));
$("goal-custom")?.addEventListener("change",()=>{const n=Number($("goal-custom").value);if(Number.isInteger(n)&&n>=3&&n<=100)setGoal(n);else $("notice").textContent="Укажи число от 3 до 100.";});
async function load() {
  if (isDemo) { loadDemo(); return; }
  if (!initData) { $("status").textContent = "Открой приложение через Telegram-бота."; return; }
  const response = await fetch("/api/bootstrap", { headers });
  if (!response.ok) { showConnectionError("Не удалось загрузить профиль. Проверь соединение и попробуй ещё раз."); return; }
  const data = await response.json();
  $("welcome-name").textContent = "Привет, " + (data.user.display_name || "друг") + "!";
  if ($("course-level")) $("course-level").textContent = String(data.user.current_level || "PRE-A1").toUpperCase();
  $("goal").textContent = `${data.user.daily_word_goal} слов`;
  $("learned").textContent = data.stats.learned;
  $("xp").textContent = data.stats.xp;
  $("due").textContent = data.stats.due;
  $("streak").textContent = data.stats.streak || 0;
  const dailyDone=data.daily?.completed||0, dailyTarget=data.daily?.target||data.user.daily_word_goal;
  updateProgress(dailyDone,dailyTarget);
  $("status").textContent="Сегодня "+dailyDone+" из "+dailyTarget+" слов. Продолжай в своём темпе.";
  setGoal(data.user.daily_word_goal);
  $("reminder-time").value=data.user.reminder_time||"09:00";
  $("reminders-enabled").checked=Number(data.user.reminder_enabled)!==0;
  const board = await fetch("/api/leaderboard", { headers });
  if (board.ok) {
    const result = await board.json();
    $("leaderboard").innerHTML = result.leaderboard.length ? result.leaderboard.map((row,i)=>`<p>${i+1}. ${escapeHtml(row.display_name)} — ${row.xp} XP</p>`).join("") : "Пока нет участников";
  }
  $("start-placement").onclick=()=>startPlacement(headers);
  loadDialogues(headers).catch(()=>{$("dialogue-list").textContent="Не удалось загрузить разговорные сценарии.";});
  const dailyWordsResponse = await fetch("/api/daily-words", { headers });
  if (dailyWordsResponse.ok) {
    const dailyWordsData = await dailyWordsResponse.json();
    const voiceSelect = $("voice-word");
    if (voiceSelect) voiceSelect.innerHTML = (dailyWordsData.words || []).map(word =>
      "<option value=\"" + word.id + "\" data-word=\"" + escapeHtml(word.word) + "\">" +
      escapeHtml(word.word) + " — " + escapeHtml(word.translation) + "</option>"
    ).join("") || "<option value=\"\">Пока нет новых слов для практики</option>";
  }
  const pathResponse = await fetch("/api/path", { headers });
  if(pathResponse.ok){
    const pd=await pathResponse.json();
    const firstUnlocked=(pd.sections||[]).flatMap(x=>x.steps||[]).find(x=>x.unlocked&&!x.completed);
    $("start-study").onclick=()=>{if(firstUnlocked)startPathLesson(Number(firstUnlocked.id),headers);else document.querySelector("#path-section").scrollIntoView({behavior:"smooth"});};
    $("hearts").textContent="❤️ "+pd.hearts;
    $("review-refresh").innerHTML=pd.review?.due_count>0&&pd.review?.lesson_id?"<button id=daily-refresh class=answer-button>🔁 Начать повторение · "+pd.review.due_count+" слов</button>":"<p class=muted>🎉 На сегодня повторение закончено. Новые слова появятся здесь, когда придёт время их закрепить.</p>";
    if(pd.review?.due_count>0&&pd.review?.lesson_id)$("daily-refresh").onclick=()=>startPathLesson(Number(pd.review.lesson_id),headers);
    $("path").innerHTML=(pd.sections||[]).map(section=>"<h3>"+escapeHtml(section.title)+" · "+escapeHtml(section.level)+"</h3>"+section.steps.map(step=>"<div class='path-unit "+(step.unlocked?"":"locked")+"'><b>"+(step.completed?"🏆":step.unlocked?"⭐":"🔒")+" "+step.unit_number+". "+escapeHtml(step.title)+"</b><p>"+step.learned+"/"+step.word_count+" слов · "+(step.grammar_count||0)+" грамматических тем"+"</p><button class='path-start' data-start='"+step.id+"' "+(step.unlocked?"":"disabled")+">Начать урок</button><button class='path-start legendary-start' data-legendary='"+step.id+"' "+(step.completed?"":"disabled")+">🏆 Легендарный · 40 XP</button></div>").join("")).join("");
    document.querySelectorAll("[data-start]").forEach(b=>b.addEventListener("click",()=>startPathLesson(Number(b.dataset.start),headers)));
    document.querySelectorAll("[data-legendary]").forEach(b=>b.addEventListener("click",()=>startPathLesson(Number(b.dataset.legendary),headers,"legendary")));
  }

}

const demoQuestions = [
 {type:"СЛОВАРЬ",prompt:"Как сказать «Доброе утро»?",answers:["Good morning","Good evening","Good night"],correct:0,why:"Good morning используют при встрече утром."},
 {type:"ФРАЗЫ",prompt:"Выбери естественный ответ: “How are you?”",answers:["I'm fine, thanks.","I have 25 years.","I am agree."],correct:0,why:"I'm fine, thanks — естественный ответ на вопрос о самочувствии."},
 {type:"ГРАММАТИКА",prompt:"Выбери правильный вариант: “She ___ a student.”",answers:["are","is","am"],correct:1,why:"С he / she / it используется форма глагола be — is."},
 {type:"ПОРЯДОК СЛОВ",prompt:"Собери правильное предложение: «Я живу в Амстердаме».",answers:["I live in Amsterdam.","I am live Amsterdam.","I lives in Amsterdam."],correct:0,why:"С I используется live; перед названием города ставим in."},
 {type:"ОБЩЕНИЕ",prompt:"Как вежливо попросить повторить?",answers:["Could you repeat that, please?","Repeat now!","What you say?"],correct:0,why:"Could you…? — вежливая форма просьбы."}
];
let demoPosition=0,demoCorrect=0,demoXp=0;
let activeDemoLesson=false;
let pathPracticeCompleted=false;
function loadDemo(){
  $("demo-banner").hidden=false;
  $("welcome-name").textContent="Привет, будущий полиглот!";
  $("course-level").textContent="PRE-A1 → A1";
  $("goal").textContent="5 заданий";
  $("learned").textContent="12";
  $("xp").textContent="0";
  $("due").textContent="3";
  $("streak").textContent="1";
  updateProgress(0,5);
  $("status").textContent="Ознакомительный маршрут: попробуй короткий урок.";
  $("hearts").textContent="❤️ ∞";
  $("review-refresh").innerHTML="<p class='muted'>Здесь будут собираться слова, которые пора повторить. В демо доступны 3 примера.</p><button class='answer-button' id='demo-review'>Повторить 3 слова</button>";
  $("demo-review").onclick=()=>startDemoLesson(true);
  $("path").innerHTML=[
    ["PRE-A1","Первые слова и приветствия","Открыт · 5 заданий",true],
    ["A1","Знакомство и простые фразы","Следующий этап",false],
    ["A2","Повседневная жизнь","Откроется после A1",false],
    ["B1","Уверенное общение","Впереди",false],
    ["B2–C2","Свободный английский","Долгосрочная цель",false]
  ].map(x => '<div class="path-unit ' + (x[3] ? '' : 'locked') + '"><b>' + (x[3] ? '⭐ ' : '🔒 ') + x[0] + ' · ' + x[1] + '</b><p>' + x[2] + '</p>' + (x[3] ? '<button class="path-start" data-demo-start>Начать ознакомительный урок</button>' : '') + '</div>').join("");
  document.querySelector("[data-demo-start]").onclick=()=>startDemoLesson(false);
  $("start-study").onclick=()=>startDemoLesson(false);
  $("start-placement").textContent="Посмотреть пример диагностики";
  $("start-placement").onclick=()=>startDemoLesson(true);
  $("dialogue-list").innerHTML="<div class='dialogue-scenario'><div class='dialogue-meta'><b>A1</b><span>Пример диалога</span></div><h3>Знакомство в кафе</h3><p>Собеседник: “Hi! Is this seat free?”</p><p>Выбери естественный ответ:</p><div class='answer-options'><button data-demo-dialogue='1'>Yes, of course. Please sit down.</button><button data-demo-dialogue='0'>I am 20 years.</button></div><p id='demo-dialogue-feedback' class='muted' aria-live='polite'></p></div>";
  document.querySelectorAll("[data-demo-dialogue]").forEach(b=>b.onclick=()=>{$("demo-dialogue-feedback").textContent=b.dataset.demoDialogue==="1"?"✓ Отлично! Вежливый и естественный ответ.":"Попробуй ещё раз: здесь нужно разрешить человеку сесть.";});
  $("voice-status").textContent="В ознакомительном режиме голосовой ввод не отправляет записи на сервер. Открой приложение через Telegram для полной практики.";
  $("voice-play").onclick=()=>{if(window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance("Good morning. How are you?"));}};
  $("voice-record").disabled=true;
  $("voice-record").textContent="Доступно в полном режиме";
}
function startDemoLesson(review=false){
  demoPosition=0;demoCorrect=0;activeDemoLesson=true;pathPracticeCompleted=true;
  $("path-practice").hidden=false;
  $("path-practice-title").textContent=review?"Повторение · демо":"Первый урок · PRE-A1";
  $("practice-count").textContent="5 заданий";
  showAppPage("path-section");
  renderDemoQuestion();
  $("path-practice").scrollIntoView({behavior:"smooth",block:"start"});
}
function renderDemoQuestion(){
  const q=demoQuestions[demoPosition];
  $("practice-count").textContent=(demoPosition+1)+" / "+demoQuestions.length;
  $("path-practice-body").innerHTML="<div class='demo-progress'><span style='width:"+((demoPosition)/demoQuestions.length*100)+"%'></span></div><p class='eyebrow'>"+q.type+"</p><h3 class='practice-prompt'>"+q.prompt+"</h3><div class='answer-options'>"+q.answers.map((v,i)=>"<button data-demo-answer='"+i+"'>"+v+"</button>").join("")+"</div><div id='demo-feedback' aria-live='polite'></div>";
  document.querySelectorAll("[data-demo-answer]").forEach(b=>b.onclick=()=>{
    const chosen=Number(b.dataset.demoAnswer),ok=chosen===q.correct;
    if(ok){demoCorrect++;demoXp+=5;}
    document.querySelectorAll("[data-demo-answer]").forEach((x,i)=>{x.disabled=true;if(i===q.correct)x.classList.add("demo-correct");else if(i===chosen)x.classList.add("demo-wrong");});
    $("demo-feedback").innerHTML="<div class='feedback "+(ok?"":"bad")+"'><b>"+(ok?"Верно! +5 XP":"Почти! Разберёмся")+"</b><p>"+q.why+"</p><button id='demo-next' class='primary'>"+(demoPosition===demoQuestions.length-1?"Завершить урок":"Дальше")+"</button></div>";
    $("demo-next").onclick=()=>{demoPosition++;if(demoPosition<demoQuestions.length)renderDemoQuestion();else finishDemoLesson();};
  });
}
function finishDemoLesson(){
  $("xp").textContent=String(demoXp);
  updateProgress(5,5);
  $("status").textContent="Ознакомительный урок завершён!";
  $("path-practice-title").textContent="Урок завершён";
  $("practice-count").textContent="🏆 +"+demoXp+" XP";
  $("path-practice-body").innerHTML="<div class='feedback'><h3>Отличная работа!</h3><p>Правильных ответов: "+demoCorrect+" из "+demoQuestions.length+". Ты попробовал словарь, грамматику и реальные фразы.</p><p>В полной версии результат сохраняется, а система подбирает следующие задания по твоим ответам.</p><button id='demo-again' class='primary'>Пройти ещё раз</button></div>";
  $("demo-again").onclick=()=>startDemoLesson(false);
}

let activeDialogue=null;
async function loadDialogues(headers){
 const r=await fetch("/api/dialogues",{headers}),d=await r.json();if(!r.ok)throw new Error(d.error||"Dialogues unavailable");
 $("dialogue-list").innerHTML=(d.scenarios||[]).map(x=>"<div class='dialogue-scenario'><div class='dialogue-meta'><b>"+escapeHtml(x.cefr_level)+"</b><span>"+x.turn_count+" реплики</span></div><h3>"+escapeHtml(x.title_ru)+"</h3><p>"+escapeHtml(x.description)+"</p><small>"+escapeHtml(x.goal)+"</small><button class='answer-button' data-dialogue='"+escapeHtml(x.scenario_key)+"'>Начать разговор</button></div>").join("")||"Пока нет сценариев.";
 $("dialogue-list").querySelectorAll("[data-dialogue]").forEach(b=>b.onclick=()=>startDialogue(b.dataset.dialogue,headers));
}
async function startDialogue(key,headers){
 const list=$("dialogue-list"),panel=$("dialogue-practice");list.hidden=true;panel.hidden=false;$("dialogue-turn").textContent="Готовим диалог…";$("dialogue-feedback").innerHTML="";
 const r=await fetch("/api/dialogue/start",{method:"POST",headers,body:JSON.stringify({scenario_key:key})}),d=await r.json();
 if(!r.ok){$("dialogue-turn").textContent=d.error||"Не удалось начать диалог.";list.hidden=false;panel.hidden=true;return;}
 activeDialogue={id:d.session_id,headers,scenario:d.scenario,turn:d.turn,total:d.total,position:d.position};$("dialogue-progress").textContent=d.scenario.cefr_level+" · "+d.scenario.title_ru+" · "+d.position+"/"+d.total;renderDialogueTurn();
}
let activeDialogueRecorder=null;
let activeDialogueStream=null;
let dialogueAudioChunks=[];
async function toggleDialogueRecording(){
 const button=$("dialogue-record"),status=$("dialogue-voice-status"),s=activeDialogue;
 if(activeDialogueRecorder&&activeDialogueRecorder.state==="recording"){activeDialogueRecorder.stop();return;}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent="Запись не поддерживается этим браузером. Попробуй обновить Safari или Chrome.";return;}
 button.disabled=true;status.textContent="Запрашиваем доступ к микрофону…";
 try{
  activeDialogueStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  const mime=["audio/webm;codecs=opus","audio/ogg;codecs=opus","audio/mp4"].find(type=>MediaRecorder.isTypeSupported(type));
  activeDialogueRecorder=mime?new MediaRecorder(activeDialogueStream,{mimeType:mime}):new MediaRecorder(activeDialogueStream);
  dialogueAudioChunks=[];
  activeDialogueRecorder.ondataavailable=e=>{if(e.data&&e.data.size)dialogueAudioChunks.push(e.data);};
  activeDialogueRecorder.onerror=()=>{status.textContent="Ошибка записи. Попробуй ещё раз.";};
  activeDialogueRecorder.onstop=async()=>{
   const blob=new Blob(dialogueAudioChunks,{type:activeDialogueRecorder?.mimeType||"audio/webm"});
   activeDialogueStream?.getTracks().forEach(track=>track.stop());activeDialogueStream=null;
   activeDialogueRecorder=null;dialogueAudioChunks=[];
   button.disabled=true;button.textContent="⏳ Распознаём…";status.textContent="Отправляем запись на распознавание английской речи…";
   try{
    if(blob.size<100)throw new Error("Запись слишком короткая. Попробуй ещё раз.");
    if(blob.size>10*1024*1024)throw new Error("Запись больше 10 МБ. Запиши ответ короче.");
    const form=new FormData();form.append("session_id",s.id);form.append("audio",blob,"dialogue-answer."+(blob.type.includes("ogg")?"ogg":blob.type.includes("mp4")?"m4a":"webm"));
    const response=await fetch("/api/dialogue/transcribe",{method:"POST",headers:{authorization:s.headers.authorization},body:form});
    const data=await response.json();if(!response.ok)throw new Error(data.error||("HTTP "+response.status));
    $("dialogue-answer").value=data.transcript;$("dialogue-answer").focus();
    status.textContent="Распознано: проверь фразу, при необходимости исправь её и нажми «Ответить».";
   }catch(error){status.textContent=error.message||"Не удалось распознать запись.";}
   finally{button.disabled=false;button.textContent="🎙️ Записать ответ";}
  };
  activeDialogueRecorder.start();button.disabled=false;button.textContent="⏹ Остановить запись";
  status.textContent="Запись идёт… Говори по-английски и нажми «Остановить запись».";
 }catch(error){
  activeDialogueStream?.getTracks().forEach(track=>track.stop());activeDialogueStream=null;activeDialogueRecorder=null;
  button.disabled=false;button.textContent="🎙️ Записать ответ";
  status.textContent=error.name==="NotAllowedError"?"Разреши доступ к микрофону в настройках браузера или Telegram.":(error.message||"Не удалось включить микрофон.");
 }
}
function renderDialogueHint(){
 const s=activeDialogue,t=s?.turn;if(!s||!t?.hint)return;
 const host=$("dialogue-hint");if(!host)return;
 host.innerHTML="<button type='button' id='dialogue-show-hint' class='answer-button'>Показать подсказку</button>";
 $("dialogue-show-hint").onclick=()=>{host.textContent="Подсказка: "+t.hint;};
}
function renderDialogueTurn(){
 const s=activeDialogue;if(!s)return;const t=s.turn;
 if(activeDialogueRecorder?.state==="recording")activeDialogueRecorder.stop();
 $("dialogue-turn").innerHTML="<div class='dialogue-bubble'><b>"+escapeHtml(t.speaker)+"</b><p>"+escapeHtml(t.bot_message)+"</p></div><p class='dialogue-task'>"+escapeHtml(t.task_ru)+"</p><textarea id='dialogue-answer' class='practice-input' rows='3' placeholder='Напиши ответ на английском…'></textarea><div class='dialogue-voice-actions'><button id='dialogue-record' class='answer-button'>🎙️ Записать ответ</button><p id='dialogue-voice-status' class='muted' aria-live='polite'>Можно написать ответ или надиктовать его.</p></div><button id='dialogue-submit' class='primary'>Ответить</button><p id='dialogue-hint' class='dialogue-hint muted'></p>";
 renderDialogueHint();
 $("dialogue-record").onclick=toggleDialogueRecording;
 $("dialogue-submit").onclick=answerDialogue;$("dialogue-answer").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();answerDialogue();}});
}
async function answerDialogue(){
 const s=activeDialogue,input=$("dialogue-answer"),answer=input.value.trim();
 if(!answer){input.focus();return;}
 const submit=$("dialogue-submit");submit.disabled=true;
 try{
  const r=await fetch("/api/dialogue/answer",{method:"POST",headers:s.headers,body:JSON.stringify({session_id:s.id,answer})});
  const d=await r.json();
  if(!r.ok){
   $("dialogue-feedback").innerHTML="<p class='feedback bad'>"+escapeHtml(d.error||"Не удалось проверить ответ.")+"</p>";
   return;
  }
  const scoreLine=d.assessment
   ? "<p class='muted'>Задача: "+d.assessment.task_fulfilment+"/100 · Смысл: "+d.assessment.meaning+"/100 · Грамматика: "+d.assessment.grammar+"/100 · Словарь: "+d.assessment.vocabulary+"/100 · Естественность: "+d.assessment.naturalness+"/100</p>"
   : "";
  if(!d.correct){
   $("dialogue-feedback").innerHTML="<div class='feedback bad'>"+escapeHtml(d.feedback)+"</div>"+scoreLine+"<div id='dialogue-retry-hint' class='dialogue-hint muted'></div>";
   const hintHost=$("dialogue-retry-hint");
   if(d.hint){hintHost.innerHTML="<button type='button' id='dialogue-retry-show-hint' class='answer-button'>Показать подсказку</button>";$("dialogue-retry-show-hint").onclick=()=>{hintHost.textContent="Подсказка: "+d.hint;};}
   input.value="";input.focus();return;
  }
  $("dialogue-feedback").innerHTML="<div class='feedback'>✓ "+escapeHtml(d.feedback)+"</div>"+scoreLine+"<button id='dialogue-next' class='answer-button'>"+(d.done?"Завершить разговор":"Следующая реплика")+"</button>";
  $("dialogue-next").onclick=async()=>{if(d.done){await completeDialogue();return;}s.turn=d.next_turn;s.position=d.position+1;$("dialogue-progress").textContent=s.scenario.cefr_level+" · "+s.scenario.title_ru+" · "+s.position+"/"+s.total;$("dialogue-feedback").innerHTML="";renderDialogueTurn();};
 }catch(error){
  $("dialogue-feedback").innerHTML="<p class='feedback bad'>Не удалось связаться с проверкой. Ответ не засчитан — проверь соединение и отправь его ещё раз.</p>";
 }finally{
  submit.disabled=false;
 }
}
async function completeDialogue(){
 const s=activeDialogue;$("dialogue-turn").textContent="Сохраняем результат…";
 const r=await fetch("/api/dialogue/complete",{method:"POST",headers:s.headers,body:JSON.stringify({session_id:s.id})}),d=await r.json();
 if(!r.ok){$("dialogue-turn").textContent=d.error||"Не удалось завершить разговор.";return;}
 $("dialogue-progress").textContent="Разговор завершён";$("dialogue-turn").innerHTML="<div class='feedback'>🏆 Отличная работа! Ты прошёл сценарий "+escapeHtml(s.scenario.title_ru)+".<br>Опыт: +"+(d.xp||0)+" XP</div><button id='dialogue-again' class='answer-button'>Выбрать другой разговор</button>";
 $("dialogue-feedback").innerHTML="";$("dialogue-again").onclick=()=>{activeDialogue=null;$("dialogue-practice").hidden=true;$("dialogue-list").hidden=false;};$("xp").textContent=Number($("xp").textContent)+(d.xp||0);
}
async function loadLesson(unit, headers) {
  const response = await fetch(`/api/lesson?unit=${unit}`, { headers });
  if (!response.ok) { $("lesson-words").textContent = "Не удалось загрузить слова."; return; }
  const data = await response.json();
  const dailyResponse = await fetch("/api/daily-words", { headers });
  const dailyData = dailyResponse.ok ? await dailyResponse.json() : { words: [], target: 0 };
  const dailyWords = dailyData.words || [];
  $("lesson-words").innerHTML = data.words.map(v=>`<p><b>${escapeHtml(v.word)}</b> — ${escapeHtml(v.translation)} <button data-word="${escapeHtml(v.word)}" type="button">🔊</button>  <button data-learn="${v.id}" type="button">Выучил</button>${v.example_sentence ? `<br><small>${escapeHtml(v.example_sentence)}</small>` : ""}</p>`).join("") || "В этом блоке пока нет слов.";
  $("voice-word").innerHTML = dailyWords.map(v=>`<option value="${v.id}" data-word="${escapeHtml(v.word)}">${escapeHtml(v.word)} — ${escapeHtml(v.translation)}</option>`).join("") || "<option value=\"\">В этом блоке пока нет слов</option>";
  document.querySelectorAll("[data-voice-pick]").forEach(b=>b.addEventListener("click",()=>{$("voice-word").value=b.dataset.voicePick;document.querySelector("#voice").scrollIntoView({behavior:"smooth"});$("voice-status").textContent="Слово выбрано. Сначала прослушай его."; }));
  document.querySelectorAll("[data-learn]").forEach(b=>b.addEventListener("click",async()=>{ const r=await fetch("/api/word-progress",{method:"POST",headers,body:JSON.stringify({vocabulary_id:Number(b.dataset.learn),status:"learned"})}); if(r.ok){const result=await r.json();b.textContent=result.xp_awarded?"Выучено ✓":"Уже выучено ✓";b.disabled=true;if(result.xp_awarded){$("learned").textContent=Number($("learned").textContent)+1;$("xp").textContent=Number($("xp").textContent)+result.xp_awarded;}} }));
  document.querySelectorAll("[data-word]").forEach(b=>b.addEventListener("click",()=>{
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) { $("lesson-words").insertAdjacentText("beforeend","\nОзвучка не поддерживается этим браузером."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(b.dataset.word);
    utterance.lang = "en-GB";
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  }));
}
let activePlacement=null;
async function startPlacement(headers){
  const area=$("placement"),body=$("placement-body");area.hidden=false;body.textContent="Подбираем задания…";area.scrollIntoView({behavior:"smooth"});
  const r=await fetch("/api/placement/start",{headers});const d=await r.json();if(!r.ok){body.textContent=d.error||"Не удалось запустить тест.";return;}
  activePlacement={id:d.attempt_id,questions:d.questions,index:0,answers:[],headers};renderPlacementQuestion();
}
function renderPlacementQuestion(){
  const p=activePlacement,body=$("placement-body");if(!p)return;
  if(p.index>=p.questions.length){completePlacement();return;}
  const q=p.questions[p.index];const kind=q.kind==="grammar"?"ГРАММАТИКА":"СЛОВАРЬ";body.innerHTML="<p>"+(p.index+1)+"/"+p.questions.length+" · "+escapeHtml(q.level)+" · "+kind+"</p><h3>"+escapeHtml(q.prompt)+"</h3><div class='answer-options'>"+q.options.map(o=>"<button data-placement-answer='"+escapeHtml(o)+"'>"+escapeHtml(o)+"</button>").join("")+"</div>";
  body.querySelectorAll("[data-placement-answer]").forEach(b=>b.onclick=()=>{p.answers.push({position:q.position,answer:b.dataset.placementAnswer});p.index++;renderPlacementQuestion();});
}
async function completePlacement(){
  const p=activePlacement,body=$("placement-body");body.textContent="Определяем уровень…";
  const r=await fetch("/api/placement/complete",{method:"POST",headers:p.headers,body:JSON.stringify({attempt_id:p.id,answers:p.answers})});const d=await r.json();
  if(!r.ok){body.textContent=d.error||"Не удалось завершить тест.";return;}
  const breakdown=Object.entries(d.score||{}).filter(([,value])=>value.total>0).map(([level,value])=>"<p><b>"+escapeHtml(level)+"</b>: словарь "+value.vocabulary.correct+"/"+value.vocabulary.total+" · грамматика "+value.grammar.correct+"/"+value.grammar.total+"</p>").join("");
  body.innerHTML="<div class='feedback'><p>Твой предварительный уровень: <b>"+escapeHtml(d.level)+"</b></p><p>"+escapeHtml(d.message||"Диагностика завершена.")+"</p>"+breakdown+"</div><button id='placement-done' class='answer-button'>Перейти к тропе</button>";
  $("placement-done").onclick=()=>location.reload();activePlacement=null;
}
let activePathSession=null;
async function startPathLesson(id,headers,mode="core"){
  activePathSession=null;
  pathPracticeCompleted=false;
  showAppPage("path-section");
  const box=$("path-practice"),body=$("path-practice-body");box.hidden=false;body.textContent="Создаём урок…";box.scrollIntoView({behavior:"smooth"});
  const r=await fetch("/api/session/start",{method:"POST",headers,body:JSON.stringify({lesson_id:id,mode})});const d=await r.json();if(!r.ok){body.textContent=d.error||"Не удалось начать урок.";return;}
  $("path-practice-title").textContent=d.lesson.title;const grammarTopics=d.grammar||[];
  const fallbackTheory={title:d.lesson?.title||"Тема урока",learning_goal:"Понять материал и применить его в упражнениях.",intro:d.lesson?.description||"Сначала познакомься с новыми словами и правилом, затем проверь себя.",sections:grammarTopics.map(g=>({heading:g.title,body:g.explanation})),examples:[],common_errors:[],takeaway:"Старайся не угадывать, а вспоминать ответ самостоятельно."};
  activePathSession={id:d.session_id,lesson:d.lesson||null,questions:d.questions,grammar:grammarTopics,theory:d.theory||fallbackTheory,index:0,wrong:[],retry:false,headers};showAppPage("path-section");$("path-practice").scrollIntoView({behavior:"smooth",block:"start"});renderLessonIntro();
}
function renderLessonIntro(){
  const s=activePathSession,t=s?.theory,body=$("path-practice-body");if(!s||!t){renderPathQuestion();return;}
  const sections=Array.isArray(t.sections)?t.sections:[];
  const examples=Array.isArray(t.examples)?t.examples:[];
  const errors=Array.isArray(t.common_errors)?t.common_errors:[];
  let html="<section class='grammar-lesson lesson-intro'><p class='eyebrow'>СНАЧАЛА РАЗБЕРЁМСЯ</p><h3>"+escapeHtml(t.title||s.lesson?.title||"Тема урока")+"</h3>";
  if(t.learning_goal)html+="<p><b>Цель:</b> "+escapeHtml(t.learning_goal)+"</p>";
  if(t.intro)html+="<p>"+escapeHtml(t.intro)+"</p>";
  for(const section of sections.slice(0,5)){
    const heading=section.title||section.heading||"";
    const explanation=section.explanation||section.text||section.content||section.body||"";
    if(heading)html+="<h4>"+escapeHtml(heading)+"</h4>";
    if(explanation)html+="<p>"+escapeHtml(explanation)+"</p>";
    if(Array.isArray(section.examples))html+=section.examples.slice(0,2).map(ex=>"<p><b>"+escapeHtml(ex.en||ex.example||"")+"</b>"+(ex.ru?"<br><small>"+escapeHtml(ex.ru)+"</small>":"")+"</p>").join("");
  }
  if(examples.length)html+="<h4>Примеры</h4>"+examples.slice(0,4).map(ex=>"<p><b>"+escapeHtml(ex.en||"")+"</b>"+(ex.ru?"<br><small>"+escapeHtml(ex.ru)+"</small>":"")+"</p>").join("");
  if(errors.length)html+="<h4>Частые ошибки</h4><ul>"+errors.slice(0,4).map(error=>typeof error==="string"?"<li>"+escapeHtml(error)+"</li>":"<li>"+(error.wrong?"<b>"+escapeHtml(error.wrong)+"</b> → ":"")+escapeHtml(error.right||error.description||"")+(error.why?"<br><small>"+escapeHtml(error.why)+"</small>":"")+"</li>").join("")+"</ul>";
  if(t.takeaway)html+="<p class='feedback'>💡 "+escapeHtml(t.takeaway)+"</p>";
  html+="<button class='primary' id='begin-lesson-practice'>Перейти к упражнениям →</button></section>";
  body.innerHTML=html;
  $("practice-count").textContent="Разбор темы · затем практика";
  $("begin-lesson-practice").onclick=()=>renderPathQuestion();
}
function renderPathQuestion(){
  const s=activePathSession,body=$("path-practice-body");if(!s)return;
  if(s.index>=s.questions.length){finishPathPass();return;}
  const q=s.questions[s.index];q.startedAt=Date.now();let html="<p class='practice-prompt'>"+escapeHtml(q.prompt)+"</p>";
  const grammarHtml=(s.index===0||q.type==="grammar")&&s.grammar?.length?"<details class='grammar-lesson' open><summary>📘 Правило этого урока</summary>"+s.grammar.map(g=>{let examples=[];try{examples=JSON.parse(g.examples_json||"[]");}catch{}return "<article><b>"+escapeHtml(g.title)+"</b><p>"+escapeHtml(g.explanation||"")+"</p>"+(g.teaching_note?"<small>"+escapeHtml(g.teaching_note)+"</small>":"")+examples.map(ex=>"<p><b>"+escapeHtml(ex.en||"")+"</b><br><small>"+escapeHtml(ex.ru||"")+"</small></p>").join("")+"</article>";}).join("")+"</details>":"";
  if(q.type==="listen")html+="<button class='answer-button' id='path-speak'>🔊 Прослушать</button>";
  if(q.options?.length)html+="<div class='answer-options' role='group' aria-label='Варианты ответа'>"+q.options.map((o,i)=>"<button type='button' data-option-index='"+i+"'>"+escapeHtml(o)+"</button>").join("")+"</div>";
  else html+="<p class='feedback bad'>Не удалось загрузить варианты ответа. Перезапусти урок.</p>";
  body.innerHTML=grammarHtml+html;$("practice-count").textContent=(s.index+1)+"/"+s.questions.length+(s.retry?" · повтор ошибок":"");
  const speak=$("path-speak");if(speak)speak.onclick=()=>{if("speechSynthesis" in window){const u=new SpeechSynthesisUtterance(q.speak);u.lang="en-GB";u.rate=.8;speechSynthesis.speak(u);}};
  body.querySelectorAll("[data-option-index]").forEach(b=>b.onclick=()=>answerPathQuestion(q,q.options[Number(b.dataset.optionIndex)]));
}
async function answerPathQuestion(q,answer){
  const s=activePathSession,body=$("path-practice-body");body.querySelectorAll("button,input").forEach(x=>x.disabled=true);
  const r=await fetch("/api/session/answer",{method:"POST",headers:s.headers,body:JSON.stringify({session_id:s.id,position:q.position,answer,response_ms:Math.max(0,Date.now()-(q.startedAt||Date.now())),hint_used:false})});const d=await r.json();
  if(!r.ok){body.insertAdjacentHTML("beforeend","<p class='feedback bad'>"+escapeHtml(d.error||"Ошибка проверки")+"</p>");return;}
  if(!d.correct)s.wrong.push(q.position);$("hearts").textContent="❤️ "+d.hearts;
  const exampleHtml=d.correct&&d.example?"<p class='feedback-example'>"+escapeHtml(d.example)+"</p>":"";
  const answerDetails=d.correct?"<br><b>"+escapeHtml(d.expected||"")+"</b> — "+escapeHtml(d.translation||"")+exampleHtml:"";
  body.insertAdjacentHTML("beforeend","<div class='feedback "+(d.correct?"":"bad")+"'>"+escapeHtml(d.feedback)+answerDetails+"</div><button id='path-next' class='answer-button'>Дальше</button>");
  $("path-next").onclick=()=>{s.index++;renderPathQuestion();};
}
async function finishPathPass(){
  const s=activePathSession,body=$("path-practice-body");body.textContent="Проверяем результат…";
  const r=await fetch("/api/session/complete",{method:"POST",headers:s.headers,body:JSON.stringify({session_id:s.id})});const d=await r.json();
  if(!r.ok){body.textContent=d.error||"Не удалось завершить урок.";return;}
  if(d.retry>0){s.questions=s.questions.filter(q=>s.wrong.includes(q.position));s.wrong=[];s.index=0;s.retry=true;body.innerHTML="<p class='feedback'>Возвращаем задания с ошибками. Попробуй ещё раз.</p>";renderPathQuestion();return;}
  body.innerHTML="<div class='feedback'>"+(d.passed?"🏆 Блок пройден!":"Урок завершён.")+"<br>Результат: "+d.score+"/"+d.total+"<br>Опыт: +"+d.xp+" XP</div><button class='answer-button' id='return-course'>Вернуться к курсу</button>";activePathSession=null;pathPracticeCompleted=true;$("return-course").onclick=()=>{showAppPage("path-section");$("path-section").scrollIntoView({behavior:"smooth"});};
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[char])); }
$("save").addEventListener("click", async () => {
  const response = await fetch("/api/settings", { method:"POST", headers, body:JSON.stringify({ daily_word_goal:selectedGoal, reminder_time:$("reminder-time").value, reminder_enabled:$("reminders-enabled").checked }) });
  $("notice").textContent = response.ok ? "Цель сохранена ✓" : "Не удалось сохранить. Открой приложение из Telegram.";
  if (response.ok) $("goal").textContent = `${selectedGoal} слов`;
});

function currentVoiceTarget(){
  const select=$("voice-word"),opt=select?.selectedOptions?.[0];
  return {id:Number(select?.value||0),word:opt?.dataset?.word||""};
}
function speakVoiceTarget(){
  const {word}=currentVoiceTarget();
  if(!word){$("voice-status").textContent="Сначала выбери учебный блок и слово.";return;}
  if(!("speechSynthesis" in window)){ $("voice-status").textContent="Озвучка не поддерживается этим браузером.";return; }
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(word);u.lang="en-GB";u.rate=.78;
  const voices=window.speechSynthesis.getVoices();
  const voice=voices.find(v=>/^en-GB/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang));
  if(voice)u.voice=voice;
  u.onstart=()=>{$("voice-status").textContent="Слушай внимательно. Затем нажми «Повторить».";};
  u.onerror=()=>{$("voice-status").textContent="Не удалось воспроизвести звук. Проверь настройки звука."};
  window.speechSynthesis.speak(u);
}
let activeVoiceRecorder = null;
let activeVoiceStream = null;
async function recordVoiceTarget(){
  const {id,word}=currentVoiceTarget();
  if(!id||!word){$("voice-status").textContent="Сначала выбери слово из урока.";return;}
  if(activeVoiceRecorder && activeVoiceRecorder.state==="recording"){activeVoiceRecorder.stop();return;}
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){
    $("voice-status").textContent="Запись аудио не поддерживается этим браузером. Попробуй обновить Safari.";return;
  }
  $("voice-result").innerHTML="";$("voice-status").textContent="Запрашиваем доступ к микрофону…";
  try{
    activeVoiceStream=await navigator.mediaDevices.getUserMedia({audio:true});
    const mimeCandidates=["audio/mp4","audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus"];
    const mimeType=mimeCandidates.find(type=>MediaRecorder.isTypeSupported?.(type));
    const recorder=new MediaRecorder(activeVoiceStream,mimeType?{mimeType}:undefined);
    activeVoiceRecorder=recorder;const chunks=[];
    recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
    recorder.onerror=()=>{$("voice-status").textContent="Ошибка записи. Попробуй ещё раз.";};
    recorder.onstop=async()=>{
      activeVoiceStream?.getTracks().forEach(track=>track.stop());activeVoiceStream=null;activeVoiceRecorder=null;
      $("voice-record").textContent="🎙️ Повторить";
      const blob=new Blob(chunks,{type:recorder.mimeType||"audio/mp4"});
      if(!blob.size){$("voice-status").textContent="Запись пустая. Попробуй ещё раз.";return;}
      $("voice-status").textContent="Отправляем запись на распознавание…";
      try{
        const form=new FormData();form.append("vocabulary_id",String(id));
        const ext=blob.type.includes("webm")?"webm":blob.type.includes("ogg")?"ogg":"m4a";
        form.append("audio",blob,"pronunciation."+ext);
        const response=await fetch("/api/voice/attempt",{method:"POST",headers:{authorization:headers.authorization},body:form});
        const data=await response.json();if(!response.ok)throw new Error(data.error||("HTTP "+response.status));
        const good=data.score>=95;
        $("voice-result").innerHTML="<div class='voice-result "+(good?"":"low")+"'><div class='voice-score'>"+data.score+"%</div><b>"+(good?"Речь распознана!":"Попробуй ещё раз")+"</b><p>Система услышала: <b>"+escapeHtml(data.transcript)+"</b></p><p>Нужно произнести: <b>"+escapeHtml(data.expected)+"</b></p><small>"+escapeHtml(data.feedback)+"</small><small>Метод: распознавание речи Whisper и сравнение текста. Фонемы, акцент и интонация не оцениваются.</small></div>";
        $("voice-status").textContent="Запись проверена и сохранена в прогрессе.";
      }catch(error){$("voice-status").textContent=error.message||"Не удалось проверить запись.";}
    };
    recorder.start();$("voice-record").textContent="⏹ Остановить запись";
    $("voice-status").textContent="Запись идёт… Произнеси слово и нажми «Остановить запись».";
    window.setTimeout(()=>{if(recorder.state==="recording")recorder.stop();},7000);
  }catch(error){
    activeVoiceStream?.getTracks().forEach(track=>track.stop());activeVoiceStream=null;activeVoiceRecorder=null;
    $("voice-record").textContent="🎙️ Повторить";
    $("voice-status").textContent=error.name==="NotAllowedError"?"Разреши доступ к микрофону в настройках Safari.":(error.message||"Не удалось включить микрофон.");
  }
}
$("voice-play")?.addEventListener("click",speakVoiceTarget);
$("voice-record")?.addEventListener("click",recordVoiceTarget);

// Переключение между самостоятельными экранами приложения.
const appPages = {
  home: ["home", "stats", "quick-actions", "placement-section", "placement"],
  "path-section": ["path-section"],
  "review-section": ["review-section"],
  voice: ["dialogue-section", "voice"],
  profile: ["stats", "profile", "leaderboard-section"]
};
function showAppPage(page) {
  const visible = new Set(appPages[page] || appPages.home);
  if (page === "path-section" && (activePathSession || activeDemoLesson || pathPracticeCompleted)) visible.add("path-practice");
  document.querySelectorAll("main.app > section, main.app > .stats").forEach(section => {
    section.hidden = !visible.has(section.id);
  });
  document.querySelectorAll(".bottom-nav a").forEach(link => {
    const active = link.getAttribute("href") === "#" + page;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  window.scrollTo({ top: 0, behavior: "auto" });
}
document.querySelectorAll("[data-open-page]").forEach(button => button.addEventListener("click", () => {
  showAppPage(button.dataset.openPage);
  const target = button.dataset.openPage === "voice" ? $("dialogue-section") : $(button.dataset.openPage);
  target?.scrollIntoView({ behavior: "smooth", block: "start" });
}));
document.querySelectorAll(".bottom-nav a").forEach(link => link.addEventListener("click", event => {
  event.preventDefault();
  showAppPage(link.getAttribute("href").slice(1));
}));
const leaderboardLink = document.querySelector(".profile-link");
if (leaderboardLink) leaderboardLink.addEventListener("click", event => {
  event.preventDefault();
  showAppPage("profile");
  $("leaderboard-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
});
function showConnectionError(message) {
  const status = $("status");
  status.textContent = message;
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "answer-button retry-load";
  retry.textContent = "Повторить загрузку";
  retry.addEventListener("click", async () => {
    retry.disabled = true;
    retry.textContent = "Загружаем…";
    try { await load(); }
    catch { retry.disabled = false; retry.textContent = "Повторить загрузку"; }
  });
  status.append(" ", retry);
}
showAppPage("home");
load().catch(() => showConnectionError("Сервер временно не отвечает. Проверь интернет и повтори загрузку."));