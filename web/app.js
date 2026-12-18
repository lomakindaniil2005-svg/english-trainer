const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
const initData = tg?.initData || "";
const headers = { "content-type": "application/json", authorization: initData ? `tma ${initData}` : "" };
const $ = id => document.getElementById(id);
let selectedGoal = 10;
const setGoal = value => {
  selectedGoal = value;
  document.querySelectorAll("[data-goal]").forEach(button => button.classList.toggle("selected", Number(button.dataset.goal) === value));
  if ($("goal-custom")) $("goal-custom").value = value;
};
document.querySelectorAll("[data-goal]").forEach(button => button.addEventListener("click", () => setGoal(Number(button.dataset.goal))));
$("goal-custom")?.addEventListener("change",()=>{const n=Number($("goal-custom").value);if(Number.isInteger(n)&&n>=3&&n<=100)setGoal(n);else $("notice").textContent="Укажи число от 3 до 100.";});
async function load() {
  if (!initData) { $("status").textContent = "Открой приложение через Telegram-бота."; return; }
  const response = await fetch("/api/bootstrap", { headers });
  if (!response.ok) { $("status").textContent = "Не удалось загрузить профиль."; return; }
  const data = await response.json();
  $("welcome-name").textContent = "Привет, " + (data.user.display_name || "друг") + "!";
  if ($("course-level")) $("course-level").textContent = String(data.user.current_level || "PRE-A1").toUpperCase();
  $("goal").textContent = `${data.user.daily_word_goal} слов`;
  $("learned").textContent = data.stats.learned;
  $("xp").textContent = data.stats.xp;
  $("due").textContent = data.stats.due;
  $("streak").textContent = data.stats.streak || 0;
  const dailyDone=data.daily?.completed||0, dailyTarget=data.daily?.target||data.user.daily_word_goal;
  $("percent").textContent=Math.min(100,Math.round(dailyDone/Math.max(1,dailyTarget)*100))+"%";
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
function renderDialogueTurn(){
 const s=activeDialogue;if(!s)return;const t=s.turn;
 if(activeDialogueRecorder?.state==="recording")activeDialogueRecorder.stop();
 $("dialogue-turn").innerHTML="<div class='dialogue-bubble'><b>"+escapeHtml(t.speaker)+"</b><p>"+escapeHtml(t.bot_message)+"</p></div><p class='dialogue-task'>"+escapeHtml(t.task_ru)+"</p><textarea id='dialogue-answer' class='practice-input' rows='3' placeholder='Напиши ответ на английском…'></textarea><div class='dialogue-voice-actions'><button id='dialogue-record' class='answer-button'>🎙️ Записать ответ</button><p id='dialogue-voice-status' class='muted' aria-live='polite'>Можно написать ответ или надиктовать его.</p></div><button id='dialogue-submit' class='primary'>Ответить</button><p class='dialogue-hint muted'>Подсказка: "+escapeHtml(t.hint)+"</p>";
 $("dialogue-record").onclick=toggleDialogueRecording;
 $("dialogue-submit").onclick=answerDialogue;$("dialogue-answer").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();answerDialogue();}});
}
async function answerDialogue(){
 const s=activeDialogue,input=$("dialogue-answer"),answer=input.value.trim();if(!answer){input.focus();return;}$("dialogue-submit").disabled=true;
 const r=await fetch("/api/dialogue/answer",{method:"POST",headers:s.headers,body:JSON.stringify({session_id:s.id,answer})}),d=await r.json();
 if(!r.ok){$("dialogue-feedback").innerHTML="<p class='feedback bad'>"+escapeHtml(d.error||"Не удалось проверить ответ.")+"</p>";$("dialogue-submit").disabled=false;return;}
 if(!d.correct){$("dialogue-feedback").innerHTML="<div class='feedback bad'>"+escapeHtml(d.feedback)+"<br><b>Вариант ответа:</b> "+escapeHtml(d.expected)+"<br><small>"+escapeHtml(d.hint)+"</small></div>";input.value="";$("dialogue-submit").disabled=false;input.focus();return;}
 $("dialogue-feedback").innerHTML="<div class='feedback'>✓ "+escapeHtml(d.feedback)+"</div><button id='dialogue-next' class='answer-button'>"+(d.done?"Завершить разговор":"Следующая реплика")+"</button>";
 $("dialogue-next").onclick=async()=>{if(d.done){await completeDialogue();return;}s.turn=d.next_turn;s.position=d.position+1;$("dialogue-progress").textContent=s.scenario.cefr_level+" · "+s.scenario.title_ru+" · "+s.position+"/"+s.total;$("dialogue-feedback").innerHTML="";renderDialogueTurn();};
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
  const q=p.questions[p.index];body.innerHTML="<p>"+(p.index+1)+"/"+p.questions.length+"</p><h3>"+escapeHtml(q.prompt)+"</h3><div class='answer-options'>"+q.options.map(o=>"<button data-placement-answer='"+escapeHtml(o)+"'>"+escapeHtml(o)+"</button>").join("")+"</div>";
  body.querySelectorAll("[data-placement-answer]").forEach(b=>b.onclick=()=>{p.answers.push({position:q.position,answer:b.dataset.placementAnswer});p.index++;renderPlacementQuestion();});
}
async function completePlacement(){
  const p=activePlacement,body=$("placement-body");body.textContent="Определяем уровень…";
  const r=await fetch("/api/placement/complete",{method:"POST",headers:p.headers,body:JSON.stringify({attempt_id:p.id,answers:p.answers})});const d=await r.json();
  if(!r.ok){body.textContent=d.error||"Не удалось завершить тест.";return;}
  body.innerHTML="<div class='feedback'>Твой предварительный уровень: <b>"+escapeHtml(d.level)+"</b><br>Тест завершён. Стартовый раздел тропы обновлён.</div><button id='placement-done' class='answer-button'>Перейти к тропе</button>";
  $("placement-done").onclick=()=>location.reload();activePlacement=null;
}
let activePathSession=null;
async function startPathLesson(id,headers,mode="core"){
  const box=$("path-practice"),body=$("path-practice-body");box.hidden=false;body.textContent="Создаём урок…";box.scrollIntoView({behavior:"smooth"});
  const r=await fetch("/api/session/start",{method:"POST",headers,body:JSON.stringify({lesson_id:id,mode})});const d=await r.json();if(!r.ok){body.textContent=d.error||"Не удалось начать урок.";return;}
  $("path-practice-title").textContent=d.lesson.title;activePathSession={id:d.session_id,questions:d.questions,grammar:d.grammar||[],index:0,wrong:[],retry:false,headers};renderPathQuestion();
}
function renderPathQuestion(){
  const s=activePathSession,body=$("path-practice-body");if(!s)return;
  if(s.index>=s.questions.length){finishPathPass();return;}
  const q=s.questions[s.index];q.startedAt=Date.now();let html="<p class='practice-prompt'>"+escapeHtml(q.prompt)+"</p>";
  const grammarHtml=(s.index===0||q.type==="grammar")&&s.grammar?.length?"<details class='grammar-lesson' open><summary>📘 Правило этого урока</summary>"+s.grammar.map(g=>{let examples=[];try{examples=JSON.parse(g.examples_json||"[]");}catch{}return "<article><b>"+escapeHtml(g.title)+"</b><p>"+escapeHtml(g.explanation||"")+"</p>"+(g.teaching_note?"<small>"+escapeHtml(g.teaching_note)+"</small>":"")+examples.map(ex=>"<p><b>"+escapeHtml(ex.en||"")+"</b><br><small>"+escapeHtml(ex.ru||"")+"</small></p>").join("")+"</article>";}).join("")+"</details>":"";
  if(q.type==="listen")html+="<button class='answer-button' id='path-speak'>🔊 Прослушать</button>";
  if(q.options?.length)html+="<div class='answer-options'>"+q.options.map(o=>"<button data-option='"+escapeHtml(o)+"'>"+escapeHtml(o)+"</button>").join("")+"</div>";
  else html+="<input id='path-answer' class='practice-input' placeholder='Твой ответ' autocomplete='off'><button id='path-submit' class='answer-button'>Проверить</button>";
  body.innerHTML=grammarHtml+html;$("practice-count").textContent=(s.index+1)+"/"+s.questions.length+(s.retry?" · повтор ошибок":"");
  const speak=$("path-speak");if(speak)speak.onclick=()=>{if("speechSynthesis" in window){const u=new SpeechSynthesisUtterance(q.speak);u.lang="en-GB";u.rate=.8;speechSynthesis.speak(u);}};
  body.querySelectorAll("[data-option]").forEach(b=>b.onclick=()=>answerPathQuestion(q,b.dataset.option));
  const submit=$("path-submit");if(submit)submit.onclick=()=>answerPathQuestion(q,$("path-answer").value);
  const input=$("path-answer");
  if(input){
    input.insertAdjacentHTML("afterend","<button id='path-mic' class='answer-button' type='button'>🎙️ Ответить голосом</button>");
    input.addEventListener("keydown",e=>{if(e.key==="Enter")answerPathQuestion(q,input.value);});
    $("path-mic").onclick=()=>{
      const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!Recognition){alert("Распознавание речи не поддерживается этим браузером. Можно ввести ответ с клавиатуры.");return;}
      const rec=new Recognition();rec.lang="en-GB";rec.interimResults=false;rec.maxAlternatives=3;
      rec.onresult=e=>{input.value=e.results[0][0].transcript;input.focus();};
      rec.onerror=()=>alert("Не удалось распознать речь. Попробуй ещё раз или введи ответ вручную.");
      rec.start();
    };
  }
}
async function answerPathQuestion(q,answer){
  const s=activePathSession,body=$("path-practice-body");body.querySelectorAll("button,input").forEach(x=>x.disabled=true);
  const r=await fetch("/api/session/answer",{method:"POST",headers:s.headers,body:JSON.stringify({session_id:s.id,position:q.position,answer,response_ms:Math.max(0,Date.now()-(q.startedAt||Date.now())),hint_used:false})});const d=await r.json();
  if(!r.ok){body.insertAdjacentHTML("beforeend","<p class='feedback bad'>"+escapeHtml(d.error||"Ошибка проверки")+"</p>");return;}
  if(!d.correct)s.wrong.push(q.position);$("hearts").textContent="❤️ "+d.hearts;
  body.insertAdjacentHTML("beforeend","<div class='feedback "+(d.correct?"":"bad")+"'>"+escapeHtml(d.feedback)+"<br><b>"+escapeHtml(d.expected||"")+"</b> — "+escapeHtml(d.translation||"")+"</div><button id='path-next' class='answer-button'>Дальше</button>");
  $("path-next").onclick=()=>{s.index++;renderPathQuestion();};
}
async function finishPathPass(){
  const s=activePathSession,body=$("path-practice-body");body.textContent="Проверяем результат…";
  const r=await fetch("/api/session/complete",{method:"POST",headers:s.headers,body:JSON.stringify({session_id:s.id})});const d=await r.json();
  if(!r.ok){body.textContent=d.error||"Не удалось завершить урок.";return;}
  if(d.retry>0){s.questions=s.questions.filter(q=>s.wrong.includes(q.position));s.wrong=[];s.index=0;s.retry=true;body.innerHTML="<p class='feedback'>Возвращаем задания с ошибками. Попробуй ещё раз.</p>";renderPathQuestion();return;}
  body.innerHTML="<div class='feedback'>"+(d.passed?"🏆 Блок пройден!":"Урок завершён.")+"<br>Результат: "+d.score+"/"+d.total+"<br>Опыт: +"+d.xp+" XP</div><button class='answer-button' onclick='location.reload()'>Вернуться к тропе</button>";activePathSession=null;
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
  home: ["home", "stats", "placement-section", "placement"],
  "path-section": ["path-section", "path-practice"],
  "review-section": ["review-section"],
  voice: ["dialogue-section", "voice"],
  profile: ["stats", "profile", "leaderboard-section"]
};
function showAppPage(page) {
  const visible = new Set(appPages[page] || appPages.home);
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
showAppPage("home");
load().catch(() => { $("status").textContent = "Ошибка соединения с сервером."; });