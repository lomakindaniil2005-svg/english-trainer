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
};
document.querySelectorAll("[data-goal]").forEach(button => button.addEventListener("click", () => setGoal(Number(button.dataset.goal))));
async function load() {
  if (!initData) { $("status").textContent = "Открой приложение через Telegram-бота."; return; }
  const response = await fetch("/api/bootstrap", { headers });
  if (!response.ok) { $("status").textContent = "Не удалось загрузить профиль."; return; }
  const data = await response.json();
  $("goal").textContent = `${data.user.daily_word_goal} слов`;
  $("learned").textContent = data.stats.learned;
  $("xp").textContent = data.stats.xp;
  $("due").textContent = data.stats.due;
  $("status").textContent = "Продолжай в своём темпе — регулярность важнее скорости.";
  setGoal(data.user.daily_word_goal);
  const board = await fetch("/api/leaderboard", { headers });
  if (board.ok) {
    const result = await board.json();
    $("leaderboard").innerHTML = result.leaderboard.length ? result.leaderboard.map((row,i)=>`<p>${i+1}. ${escapeHtml(row.display_name)} — ${row.xp} XP</p>`).join("") : "Пока нет участников";
  }
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[char])); }
$("save").addEventListener("click", async () => {
  const response = await fetch("/api/settings", { method:"POST", headers, body:JSON.stringify({ daily_word_goal:selectedGoal }) });
  $("notice").textContent = response.ok ? "Цель сохранена ✓" : "Не удалось сохранить. Открой приложение из Telegram.";
  if (response.ok) $("goal").textContent = `${selectedGoal} слов`;
});
load().catch(() => { $("status").textContent = "Ошибка соединения с сервером."; });