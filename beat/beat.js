const voices = ["鼓", "镲", "木鱼", "低音"];
const steps = 8;
const bpmPart = "(0(?:6[0-9]|7[0-9]|8[0-9]|9[0-9])|1[0-7][0-9]|180)";
const composeHash = new RegExp("^#r1-" + bpmPart + "([0-9a-f]{8})$");
const listenHash = new RegExp("^#h1-" + bpmPart + "([0-9a-f]{8})$");
const pressHash = /^#p1-[0-2][0-9a-f]{16}$/;

const playButton = document.querySelector("#play");
const dictateButton = document.querySelector("#dictate");
const gradeButton = document.querySelector("#grade");
const notice = document.querySelector("#notice");
const beat = document.querySelector("#beat");
const tempoInput = document.querySelector("#tempo");
const bpm = document.querySelector("#bpm");
const rack = document.querySelector("#rack");
const modeTitle = document.querySelector("#mode-title");

let pattern = emptyGrid();
let target = null;
let mode = "compose";
let checked = false;
let scoreText = "";
let tempo = 108;
let playing = false;
let starting = false;
let loopsRemaining = 0;
let pass = 1;
let audio = null;
let noise = null;
let timer = 0;
let stepIndex = 0;
let nextTime = 0;
let token = 0;

function emptyGrid() {
  return voices.map(() => Array(steps).fill(false));
}

function readGrid(hex) {
  const bits = [...hex].map((digit) => parseInt(digit, 16).toString(2).padStart(4, "0")).join("");
  let cursor = 0;
  return voices.map(() => Array.from({ length: steps }, () => bits[cursor++] === "1"));
}

function writeGrid(grid) {
  let bits = "";
  for (const row of grid) for (const on of row) bits += on ? "1" : "0";
  let hex = "";
  for (let i = 0; i < bits.length; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}

function encode() {
  const head = String(tempo).padStart(3, "0");
  if (mode === "compose" || !target) return "#r1-" + head + writeGrid(pattern);
  return "#h1-" + head + writeGrid(target);
}

function decodeCompose(hash) {
  const match = composeHash.exec(hash);
  if (!match) return false;
  tempo = Number(match[1]);
  pattern = readGrid(match[2]);
  target = null;
  mode = "compose";
  checked = false;
  return true;
}

function decodeListen(hash) {
  const match = listenHash.exec(hash);
  if (!match) return false;
  tempo = Number(match[1]);
  target = readGrid(match[2]);
  pattern = emptyGrid();
  mode = "listen";
  checked = false;
  return true;
}

function syncHash() {
  history.replaceState(null, "", encode());
}

function updateChrome() {
  const listening = mode === "listen";
  modeTitle.textContent = listening ? "听写" : "一小节循环";
  dictateButton.textContent = listening ? "自己排" : "听一小节";
  gradeButton.hidden = !listening;
  playButton.classList.toggle("primary", true);
  if (!playing) {
    playButton.textContent = listening ? "听三遍" : "播放";
    playButton.setAttribute("aria-pressed", "false");
  }
  rack.setAttribute("aria-label", listening ? "把听到的节奏点在这里" : "四件乐器，各八拍");
}

function paint() {
  tempoInput.value = String(tempo);
  bpm.textContent = String(tempo);
  for (const button of rack.querySelectorAll(".cell")) {
    const voice = Number(button.dataset.voice);
    const step = Number(button.dataset.step);
    const on = pattern[voice][step];
    const want = checked && target ? target[voice][step] : null;
    button.setAttribute("aria-pressed", String(on));
    let detail = on ? "已点亮" : "空";
    button.classList.remove("is-hit", "is-miss", "is-extra");
    if (want !== null) {
      if (want && on) {
        detail = "对了";
        button.classList.add("is-hit");
      } else if (want) {
        detail = "漏了";
        button.classList.add("is-miss");
      } else if (on) {
        detail = "多了";
        button.classList.add("is-extra");
      }
    }
    button.setAttribute("aria-label", voices[voice] + "第 " + (step + 1) + " 拍，" + detail);
  }
}

function renderRack() {
  rack.replaceChildren();
  voices.forEach((name, voice) => {
    const row = document.createElement("div");
    row.className = "row";
    const label = document.createElement("span");
    label.className = "name";
    label.textContent = name;
    row.append(label);
    for (let step = 0; step < steps; step += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cell";
      button.dataset.voice = String(voice);
      button.dataset.step = String(step);
      button.addEventListener("click", () => {
        pattern[voice][step] = !pattern[voice][step];
        if (checked) {
          checked = false;
          scoreText = "";
          notice.textContent = "改完再按对一下。";
        }
        paint();
        syncHash();
      });
      row.append(button);
    }
    rack.append(row);
  });
  paint();
}

function makeTarget() {
  const tempos = [84, 96, 108, 120, 132];
  tempo = tempos[Math.floor(Math.random() * tempos.length)];
  const next = emptyGrid();
  const count = 6 + Math.floor(Math.random() * 5);
  const used = new Set();
  while (used.size < count) {
    const voice = Math.floor(Math.random() * voices.length);
    const step = Math.floor(Math.random() * steps);
    const key = voice + ":" + step;
    if (used.has(key)) continue;
    used.add(key);
    next[voice][step] = true;
  }
  return next;
}

function enterListen(nextTarget) {
  halt();
  mode = "listen";
  checked = false;
  scoreText = "";
  target = nextTarget;
  pattern = emptyGrid();
  paint();
  updateChrome();
  syncHash();
  notice.textContent = "按「听三遍」，再把听到的点在格子上。";
}

function enterCompose() {
  halt();
  mode = "compose";
  checked = false;
  scoreText = "";
  target = null;
  paint();
  updateChrome();
  syncHash();
  notice.textContent = "";
}

async function ensureAudio() {
  if (!audio) audio = new AudioContext();
  if (audio.state !== "running") await audio.resume();
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate * 0.2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return audio;
}

function hit(voice, time) {
  const gain = audio.createGain();
  gain.connect(audio.destination);
  if (voice < 2) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = voice === 0 ? "lowpass" : "highpass";
    filter.frequency.value = voice === 0 ? 180 : 5000;
    source.connect(filter);
    filter.connect(gain);
    gain.gain.setValueAtTime(voice === 0 ? 0.85 : 0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (voice === 0 ? 0.16 : 0.05));
    source.start(time);
    source.stop(time + 0.2);
    return;
  }
  const osc = audio.createOscillator();
  osc.type = "sine";
  osc.connect(gain);
  if (voice === 2) {
    osc.frequency.setValueAtTime(880, time);
    osc.frequency.exponentialRampToValueAtTime(240, time + 0.07);
    gain.gain.setValueAtTime(0.35, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    osc.start(time);
    osc.stop(time + 0.09);
  } else {
    osc.frequency.value = 82.4;
    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.start(time);
    osc.stop(time + 0.23);
  }
}

function showStep(index, stamp, passNow) {
  if (stamp !== token) return;
  for (const button of rack.querySelectorAll(".cell")) {
    button.classList.toggle("is-now", Number(button.dataset.step) === index);
  }
  beat.textContent = mode === "listen"
    ? "第 " + passNow + " 遍，第 " + (index + 1) + " 拍"
    : "第 " + (index + 1) + " 拍";
}

function scheduler() {
  if (!playing) return;
  const horizon = audio.currentTime + 0.15;
  let finiteDone = false;
  while (nextTime < horizon) {
    const when = nextTime;
    const index = stepIndex;
    const grid = mode === "compose" ? pattern : target;
    grid.forEach((row, voice) => { if (row[index]) hit(voice, when); });
    const delay = Math.max(0, (when - audio.currentTime) * 1000);
    const stamp = token;
    const passNow = pass;
    setTimeout(() => showStep(index, stamp, passNow), delay);
    nextTime += 60 / tempo / 2;
    stepIndex = (stepIndex + 1) % steps;
    if (stepIndex === 0 && loopsRemaining > 0) {
      loopsRemaining -= 1;
      if (loopsRemaining === 0) {
        const stampStop = token;
        const stopDelay = Math.max(0, (nextTime - audio.currentTime) * 1000);
        setTimeout(() => { if (stampStop === token) finishPass(); }, stopDelay);
        finiteDone = true;
        break;
      }
      pass += 1;
    }
  }
  if (playing && !finiteDone) timer = setTimeout(scheduler, 25);
}

function clearPlayhead() {
  beat.textContent = "";
  for (const button of rack.querySelectorAll(".is-now")) button.classList.remove("is-now");
}

function halt() {
  playing = false;
  token += 1;
  clearTimeout(timer);
  clearPlayhead();
  if (playButton) {
    playButton.setAttribute("aria-pressed", "false");
    playButton.textContent = mode === "listen" ? "听三遍" : "播放";
  }
}

function finishPass() {
  playing = false;
  token += 1;
  clearTimeout(timer);
  clearPlayhead();
  playButton.textContent = mode === "listen" ? "听三遍" : "播放";
  playButton.setAttribute("aria-pressed", "false");
  if (mode === "listen") notice.textContent = checked ? scoreText : "听完了。把记住的点在格子上，再按对一下。";
  else notice.textContent = "";
}

async function startPlay() {
  if (mode === "listen" && !target) return;
  try {
    await ensureAudio();
  } catch {
    notice.textContent = "这台浏览器没有放出声音。";
    return;
  }
  if (audio.state !== "running") {
    notice.textContent = "声音被浏览器拦住了，再按一次播放。";
    return;
  }
  playing = true;
  token += 1;
  stepIndex = 0;
  pass = 1;
  loopsRemaining = mode === "listen" ? 3 : 0;
  nextTime = audio.currentTime + 0.05;
  playButton.textContent = "停止";
  playButton.setAttribute("aria-pressed", "true");
  notice.textContent = mode === "listen" ? "正在听，共三遍" : "正在循环";
  scheduler();
}

function grade() {
  if (mode !== "listen" || !target) return;
  let same = 0;
  let miss = 0;
  let extra = 0;
  target.forEach((row, voice) => {
    row.forEach((want, step) => {
      const got = pattern[voice][step];
      if (want === got) same += 1;
      else if (want) miss += 1;
      else extra += 1;
    });
  });
  checked = true;
  scoreText = same === 32
    ? "32 格全部听对了。"
    : "32 格里对上 " + same + " 格，漏了 " + miss + " 个，多了 " + extra + " 个。";
  notice.textContent = scoreText;
  paint();
}

playButton.addEventListener("click", async () => {
  if (playing) {
    const listening = mode === "listen";
    halt();
    notice.textContent = listening ? (checked ? scoreText : "已停止。可以再听三遍。") : "";
    return;
  }
  if (starting) return;
  starting = true;
  try {
    await startPlay();
  } finally {
    starting = false;
  }
});

dictateButton.addEventListener("click", () => {
  if (mode === "listen") enterCompose();
  else enterListen(makeTarget());
});

gradeButton.addEventListener("click", grade);

document.querySelector("#clear").addEventListener("click", () => {
  pattern = emptyGrid();
  if (checked) {
    checked = false;
    scoreText = "";
  }
  paint();
  syncHash();
  if (mode === "listen") notice.textContent = "格子已清空。可以再听三遍。";
});

tempoInput.addEventListener("input", () => {
  tempo = Number(tempoInput.value);
  bpm.textContent = String(tempo);
  syncHash();
});

document.querySelector("#share").addEventListener("click", async () => {
  syncHash();
  const url = new URL(location.href);
  const copied = mode === "listen" ? "听写链接已复制" : "节奏链接已复制";
  try {
    await navigator.clipboard.writeText(url.href);
    notice.textContent = copied;
  } catch {
    const field = document.querySelector("#link");
    document.querySelector("#manual").hidden = false;
    field.value = url.href;
    field.focus();
    field.select();
    notice.textContent = "请从下面复制链接";
  }
});

if (pressHash.test(location.hash)) {
  location.replace("../press/" + location.hash);
} else {
  const hash = location.hash.toLowerCase();
  if (!decodeListen(hash) && !decodeCompose(hash)) tempo = 108;
  renderRack();
  updateChrome();
  syncHash();
  if (mode === "listen") notice.textContent = "按「听三遍」，再把听到的点在格子上。";
}
