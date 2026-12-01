const total = 20;
const modes = {
  add: { name: "足し算", symbol: "＋", digits: [[1, 1], [2, 1], [2, 2], [3, 2], [3, 3]], solve: (a, b) => a + b },
  subtract: { name: "引き算", symbol: "−", digits: [[1, 1], [2, 1], [2, 2], [3, 2], [3, 3]], solve: (a, b) => a - b },
  multiply: { name: "掛け算", symbol: "×", digits: [[1, 1], [2, 1], [2, 2], [3, 2], [3, 3]], solve: (a, b) => a * b },
  divide: { name: "割り算", symbol: "÷", digits: [[1, 1], [2, 1], [2, 2], [3, 2], [3, 3]], solve: (a, b) => a / b },
};
const element = (id) => document.getElementById(id);
const choice = (name) => document.querySelector(`input[name="${name}"]:checked`).value;
let game;

function formatTime(tenths) {
  const minutes = String(Math.floor(tenths / 600)).padStart(2, "0");
  const seconds = String(Math.floor(tenths / 10) % 60).padStart(2, "0");
  return `${minutes}:${seconds}.${tenths % 10}`;
}

function bestKey(operation, level) {
  return `keisan-master.best.${operation}.${level}`;
}

function readBest(key) {
  try {
    const value = localStorage.getItem(key);
    if (value !== null && /^\d+$/.test(value) && Number.isSafeInteger(Number(value))) return Number(value);
  } catch {
    return null;
  }
  return null;
}

function refreshSetup() {
  const operation = choice("operation");
  const level = Number(choice("level"));
  const [left, right] = modes[operation].digits[level - 1];
  element("level-note").textContent = operation === "divide"
    ? `商が${left}桁、割る数が${right}桁（あまりなし）`
    : `${left}桁 ${modes[operation].symbol} ${right}桁`;
  const best = readBest(bestKey(operation, level));
  element("best").textContent = best === null ? "—" : formatTime(best);
}

function randomNumber(digits) {
  const minimum = 10 ** (digits - 1);
  return minimum + Math.floor(Math.random() * (10 ** digits - minimum));
}

function makeQuestions(operation, level) {
  const mode = modes[operation];
  const [left, right] = mode.digits[level - 1];
  const questions = new Map();
  while (questions.size < total) {
    let a = randomNumber(left);
    let b = randomNumber(right);
    if (operation === "subtract" && a < b) [a, b] = [b, a];
    if (operation === "divide") a *= b;
    const expression = `${a} ${mode.symbol} ${b}`;
    questions.set(expression, { expression, answer: mode.solve(a, b) });
  }
  return [...questions.values()];
}

function show(screen) {
  for (const id of ["setup", "game", "result"]) element(id).hidden = id !== screen;
}

function currentTime() {
  return Math.floor((performance.now() - game.started) / 100);
}

function renderQuestion() {
  element("count").textContent = `${game.index + 1} / ${total} 問`;
  element("progress").value = game.index;
  element("problem").textContent = game.questions[game.index].expression;
  element("problem").focus({ preventScroll: true });
}

function start() {
  if (game) return;
  const operation = choice("operation");
  const level = Number(choice("level"));
  game = {
    key: bestKey(operation, level),
    mode: `${modes[operation].name}・レベル ${level}`,
    questions: makeQuestions(operation, level),
    index: 0,
    entry: "",
  };
  element("mode").textContent = game.mode;
  element("timer").textContent = formatTime(0);
  element("feedback").textContent = "";
  element("answer").textContent = "—";
  show("game");
  renderQuestion();
  game.started = performance.now();
  game.interval = setInterval(() => { element("timer").textContent = formatTime(currentTime()); }, 100);
}

function endGame() {
  clearInterval(game.interval);
  game = undefined;
}

function finish() {
  const time = currentTime();
  const previous = readBest(game.key);
  let message = `自己ベスト ${formatTime(previous ?? time)}`;
  if (previous === null || time < previous) {
    try {
      localStorage.setItem(game.key, String(time));
      message = "自己ベスト更新！";
    } catch {
      message = "この端末の設定では記録を保存できませんでした。";
    }
  }
  element("result-mode").textContent = game.mode;
  element("result-time").textContent = formatTime(time);
  element("result-best").textContent = message;
  endGame();
  show("result");
  element("result-title").focus();
}

function handleKey(key) {
  if (!game) return;
  if (key === "Enter") {
    if (game.entry === "") {
      element("feedback").textContent = "答えを入力してください。";
      return;
    }
    if (Number(game.entry) !== game.questions[game.index].answer) {
      element("feedback").textContent = "もう一度計算してみよう。";
    } else {
      game.index += 1;
      if (game.index === total) {
        finish();
        return;
      }
      element("feedback").textContent = "";
      renderQuestion();
    }
    game.entry = "";
  } else {
    element("feedback").textContent = "";
    if (key === "Backspace") game.entry = game.entry.slice(0, -1);
    else if (game.entry.length < 6) game.entry += key;
  }
  element("answer").textContent = game.entry || "—";
}

function goHome() {
  refreshSetup();
  show("setup");
  element("start").focus();
}

document.querySelectorAll("fieldset").forEach((fieldset) => fieldset.addEventListener("change", refreshSetup));
element("start").addEventListener("click", start);
element("retry").addEventListener("click", start);
element("home").addEventListener("click", goHome);
element("quit").addEventListener("click", () => {
  endGame();
  goHome();
});
element("keypad").addEventListener("click", (event) => {
  const key = event.target.closest("button")?.dataset.key;
  if (key) handleKey(key);
});
document.addEventListener("keydown", (event) => {
  if (!game || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === "Enter" && event.target.tagName === "BUTTON") return;
  if (/^[0-9]$/.test(event.key) || ["Backspace", "Enter"].includes(event.key)) {
    event.preventDefault();
    handleKey(event.key);
  }
});
refreshSetup();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => { element("offline-status").textContent = "オフラインでプレイできます"; })
    .catch(() => { element("offline-status").textContent = "オフラインの準備ができませんでした"; });
} else {
  element("offline-status").textContent = "オフライン機能には HTTPS が必要です";
}
