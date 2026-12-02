const total = 20;
const ones = (number) => number % 10;
const tens = (number) => number - ones(number);
const answer = (value, label = "答えを入力") => ({ value, label });
const levelRule = (description, left, right, accepts, steps) => ({
  description, left, right, accepts, steps,
});
const any = () => true;
const carry = (a, b) => ones(a) + ones(b) >= 10;
const borrow = (a, b) => ones(a) < b;
const add = (a, b) => [answer(a + b)];
const subtract = (a, b) => [answer(a - b)];
const multiply = (a, b) => [answer(a * b)];
const quotient = (a, b) => Math.floor(a / b);
const divide = (a, b) => [answer(quotient(a, b), "商を入力")];
const divideWithRemainder = (a, b) => [...divide(a, b), answer(a % b, "あまりを入力")];
const multiplyByPlace = (number, factor) => [
  answer(tens(number) * factor, `${tens(number)} × ${factor} の答え`),
  answer(ones(number) * factor, `${ones(number)} × ${factor} の答え`),
  answer(number * factor, "2つの答えを足す"),
];
const modes = {
  add: { name: "足し算", symbol: "＋", levels: [
    levelRule("1桁＋1桁（繰り上がりあり）", [1, 9], [1, 9], carry, add),
    levelRule("2桁＋1桁（繰り上がりあり）", [10, 99], [1, 9], carry, add),
    levelRule("2桁＋2桁（繰り上がりあり・答えは2桁）", [10, 99], [10, 99], (a, b) => carry(a, b) && a + b < 100, add),
    levelRule("2桁＋2桁（答えは3桁）", [10, 99], [10, 99], (a, b) => a + b >= 100, add),
    levelRule("十の位と一の位を別々に足す", [10, 99], [10, 99], any, (a, b) => [
      answer(tens(a) + tens(b), `${tens(a)} ＋ ${tens(b)} の答え`),
      answer(ones(a) + ones(b), `${ones(a)} ＋ ${ones(b)} の答え`),
      answer(a + b, "2つの答えを足す"),
    ]),
  ] },
  subtract: { name: "引き算", symbol: "−", levels: [
    levelRule("1桁−1桁", [1, 9], [1, 9], (a, b) => a >= b, subtract),
    levelRule("末尾が0の2桁−1桁", [20, 90], [1, 9], (a) => ones(a) === 0, subtract),
    levelRule("2桁−1桁（繰り下がりなし）", [10, 99], [1, 9], (a, b) => !borrow(a, b), subtract),
    levelRule("繰り下がりあり・答えの一の位だけ", [11, 99], [1, 9], borrow, (a, b) => [
      answer(ones(a - b), "答えの一の位だけを入力"),
    ]),
    levelRule("2桁−1桁（繰り下がりあり）", [11, 99], [1, 9], borrow, subtract),
  ] },
  multiply: { name: "掛け算", symbol: "×", levels: [
    levelRule("1桁×1桁", [1, 9], [1, 9], any, multiply),
    levelRule("末尾が0の2桁×1桁", [10, 90], [1, 9], (a) => ones(a) === 0, multiply),
    levelRule("2桁×1桁を位ごとに計算", [11, 99], [2, 9], (a) => ones(a) !== 0, multiplyByPlace),
    levelRule("1桁×2桁を位ごとに計算", [2, 9], [11, 99], (a, b) => ones(b) !== 0, (a, b) => multiplyByPlace(b, a)),
    levelRule("2桁×1桁の答えを直接入力", [11, 99], [2, 9], (a) => ones(a) !== 0, multiply),
  ] },
  divide: { name: "割り算", symbol: "÷", levels: [
    levelRule("2桁÷1桁（商は1桁・あまりなし）", [10, 99], [2, 9], (a, b) => quotient(a, b) < 10 && a % b === 0, divide),
    levelRule("2桁÷1桁（商は1桁・あまりあり）", [10, 99], [2, 9], (a, b) => quotient(a, b) < 10 && a % b !== 0, divideWithRemainder),
    levelRule("末尾が0の3桁÷1桁（商は10の倍数）", [100, 810], [2, 9], (a, b) => a % (10 * b) === 0 && quotient(a, b) < 100, divide),
    levelRule("2桁÷1桁（商は2桁・あまりなし）", [10, 99], [2, 9], (a, b) => quotient(a, b) >= 10 && a % b === 0, divide),
    levelRule("2桁÷1桁（商は2桁・あまりあり）", [10, 99], [2, 9], (a, b) => quotient(a, b) >= 10 && a % b !== 0, divideWithRemainder),
  ] },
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
  return `keisan-master.best.v2.${operation}.${level}`;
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
  element("level-note").textContent = modes[operation].levels[level - 1].description;
  const best = readBest(bestKey(operation, level));
  element("best").textContent = best === null ? "—" : formatTime(best);
}

function makeQuestions(operation, level) {
  const mode = modes[operation];
  const rule = mode.levels[level - 1];
  const candidates = [];
  for (let a = rule.left[0]; a <= rule.left[1]; a += 1) {
    for (let b = rule.right[0]; b <= rule.right[1]; b += 1) {
      if (rule.accepts(a, b)) candidates.push([a, b]);
    }
  }
  for (let index = 0; index < total; index += 1) {
    const pick = index + Math.floor(Math.random() * (candidates.length - index));
    [candidates[index], candidates[pick]] = [candidates[pick], candidates[index]];
  }
  return candidates.slice(0, total).map(([a, b]) => ({
    expression: `${a} ${mode.symbol} ${b}`,
    steps: rule.steps(a, b),
  }));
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
  const question = game.questions[game.index];
  const step = question.steps[game.step];
  element("problem").textContent = question.expression;
  element("prompt").textContent = question.steps.length > 1
    ? `${game.step + 1}/${question.steps.length}　${step.label}`
    : step.label;
  const completed = question.steps.slice(0, game.step).map(({ value }) => value);
  element("partial").hidden = completed.length === 0;
  element("partial").textContent = question.steps.length === 2
    ? `商 ${completed[0] ?? ""}`
    : completed.join(" ＋ ");
  element("prompt").focus({ preventScroll: true });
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
    step: 0,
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
    const { steps } = game.questions[game.index];
    if (Number(game.entry) !== steps[game.step].value) {
      element("feedback").textContent = "もう一度計算してみよう。";
    } else {
      game.step += 1;
      if (game.step === steps.length) {
        game.index += 1;
        game.step = 0;
      }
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
