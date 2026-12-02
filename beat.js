const voices = ["鼓", "镲", "木鱼", "低音"];
const steps = 8;
const playButton = document.querySelector("#play");
const notice = document.querySelector("#notice");
const beat = document.querySelector("#beat");
const tempoInput = document.querySelector("#tempo");
const bpm = document.querySelector("#bpm");
const rack = document.querySelector("#rack");

let pattern = voices.map(() => Array(steps).fill(false));
let tempo = 108;
let playing = false;
let audio = null;
let noise = null;
let timer = 0;
let stepIndex = 0;
let nextTime = 0;
let token = 0;

function encode() {
  let bits = "";
  for (const row of pattern) for (const on of row) bits += on ? "1" : "0";
  let hex = "";
  for (let i = 0; i < bits.length; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return "#r1-" + String(tempo).padStart(3, "0") + hex;
}

function decode(hash) {
  const match = /^#r1-(0(?:6[0-9]|7[0-9]|8[0-9]|9[0-9])|1[0-7][0-9]|180)([0-9a-f]{8})$/.exec(hash);
  if (!match) return false;
  tempo = Number(match[1]);
  const bits = [...match[2]].map((digit) => parseInt(digit, 16).toString(2).padStart(4, "0")).join("");
  let cursor = 0;
  pattern = voices.map(() => Array.from({ length: steps }, () => bits[cursor++] === "1"));
  return true;
}

function syncHash() {
  history.replaceState(null, "", encode());
}

function paint() {
  tempoInput.value = String(tempo);
  bpm.textContent = String(tempo);
  for (const button of rack.querySelectorAll(".cell")) {
    const voice = Number(button.dataset.voice);
    const step = Number(button.dataset.step);
    const on = pattern[voice][step];
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-label", voices[voice] + "第 " + (step + 1) + " 拍，" + (on ? "已点亮" : "空"));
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
        paint();
        syncHash();
      });
      row.append(button);
    }
    rack.append(row);
  });
  paint();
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

function showStep(index, stamp) {
  if (stamp !== token) return;
  for (const button of rack.querySelectorAll(".cell")) {
    button.classList.toggle("is-now", Number(button.dataset.step) === index);
  }
  beat.textContent = "第 " + (index + 1) + " 拍";
}

function scheduler() {
  if (!playing) return;
  const horizon = audio.currentTime + 0.15;
  while (nextTime < horizon) {
    const when = nextTime;
    const index = stepIndex;
    pattern.forEach((row, voice) => { if (row[index]) hit(voice, when); });
    const delay = Math.max(0, (when - audio.currentTime) * 1000);
    const stamp = token;
    setTimeout(() => showStep(index, stamp), delay);
    nextTime += 60 / tempo / 2;
    stepIndex = (stepIndex + 1) % steps;
  }
  timer = setTimeout(scheduler, 25);
}

function stop() {
  playing = false;
  token += 1;
  clearTimeout(timer);
  playButton.textContent = "播放";
  playButton.setAttribute("aria-pressed", "false");
  notice.textContent = "";
  beat.textContent = "";
  for (const button of rack.querySelectorAll(".is-now")) button.classList.remove("is-now");
}

playButton.addEventListener("click", async () => {
  if (playing) {
    stop();
    return;
  }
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
  nextTime = audio.currentTime + 0.05;
  playButton.textContent = "停止";
  playButton.setAttribute("aria-pressed", "true");
  notice.textContent = "正在循环";
  scheduler();
});

document.querySelector("#clear").addEventListener("click", () => {
  pattern = voices.map(() => Array(steps).fill(false));
  paint();
  syncHash();
});

tempoInput.addEventListener("input", () => {
  tempo = Number(tempoInput.value);
  bpm.textContent = String(tempo);
  syncHash();
});

document.querySelector("#share").addEventListener("click", async () => {
  syncHash();
  const url = new URL(location.href);
  try {
    await navigator.clipboard.writeText(url.href);
    notice.textContent = "节奏链接已复制";
  } catch {
    const field = document.querySelector("#link");
    document.querySelector("#manual").hidden = false;
    field.value = url.href;
    field.focus();
    field.select();
    notice.textContent = "请从下面复制链接";
  }
});

if (/^#p1-[0-2][0-9a-f]{16}$/.test(location.hash)) {
  location.replace("./press/" + location.hash);
} else {
  if (!decode(location.hash)) tempo = 108;
  renderRack();
  syncHash();
}
