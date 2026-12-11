import { whale, noteName, scoreLink, readScore, playScore } from "./score.js";

const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const name = document.querySelector("#name");
const lift = document.querySelector("#lift");
const undo = document.querySelector("#undo");
const save = document.querySelector("#save");
const status = document.querySelector("#status");
const play = document.querySelector("#play");
const tempo = document.querySelector("#tempo");
const clear = document.querySelector("#clear");
const share = document.querySelector("#share");
const url = document.querySelector("#url");
const message = document.querySelector("#message");
const note = document.querySelector("#note");
const progress = document.querySelector("progress");
const stars = [];
let stopPlayback = null;
let sounding = null;
const cursor = { x: 720, y: 600 };
let keyboard = false;

function dot(pen, x, y, radius) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
}

// Keep the sky fixed while the visitor draws, including across undo and export.
function paintSky() {
  const sky = document.createElement("canvas");
  sky.width = sky.height = 1440;
  const pen = sky.getContext("2d");
  const dusk = pen.createLinearGradient(0, 0, 0, 1260);
  dusk.addColorStop(0, "#0c1639");
  dusk.addColorStop(.56, "#244c74");
  dusk.addColorStop(.85, "#826192");
  dusk.addColorStop(1, "#ed986c");
  pen.fillStyle = dusk;
  pen.fillRect(0, 0, 1440, 1440);

  for (let i = 0; i < 17000; i++) {
    const x = Math.random() * 1440;
    const dust = (Math.random() + Math.random() + Math.random() - 1.5) * 270;
    const y = 970 - x * .62 + 65 * Math.sin(x / 132) + dust;
    pen.fillStyle = i % 2 ? "#e1d5ff08" : "#99ebff0b";
    dot(pen, x, y, Math.random() * 7);
  }
  pen.fillStyle = "#fffced";
  for (let i = 0; i < 2400; i++) {
    pen.globalAlpha = .18 + Math.random() * .64;
    dot(pen, Math.random() * 1440, Math.random() * 1230, .5 + Math.random() ** 5 * 2.1);
  }
  pen.globalAlpha = 1;
  for (const [layer, color] of ["#4d4765", "#27344d", "#101a30"].entries()) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.moveTo(0, 1440);
    for (let x = 0; x <= 1440; x += 4) {
      const ridge = 42 * Math.sin(x / 154 + layer) + 16 * Math.cos(x / 39 + layer * 3);
      pen.lineTo(x, 1125 + layer * 55 + ridge + Math.random() * 12);
    }
    pen.lineTo(1440, 1440);
    pen.fill();
  }
  // Pine silhouettes along the near ridge.
  pen.fillStyle = "#101a30";
  for (let i = 0; i < 200; i++) {
    const x = Math.random() * 1440;
    const base = 1260 + 42 * Math.sin(x / 154 + 2) + 16 * Math.cos(x / 39 + 6);
    const height = 35 + Math.random() ** 2 * 115;
    for (let j = 0; j < 4; j++) {
      const y = base - height * (1 - j / 5);
      const width = height * (.055 + j * .025);
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + width, y + height * .42);
      pen.lineTo(x - width, y + height * .42);
      pen.fill();
    }
  }
  return sky;
}

const sky = paintSky();
function draw(showCursor = keyboard, highlight = sounding) {
  ctx.drawImage(sky, 0, 0);
  const preview = stars.length === 0;
  const points = preview ? whale : stars;
  ctx.save();
  if (preview) {
    ctx.globalAlpha = .72;
    ctx.setLineDash([11, 14]);
  }
  ctx.strokeStyle = "#ffe09b";
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (const star of points) {
    if (star.start) ctx.moveTo(star.x, star.y);
    else ctx.lineTo(star.x, star.y);
  }
  ctx.stroke();
  for (const { x, y } of points) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 58);
    glow.addColorStop(0, "#fff2aabb");
    glow.addColorStop(1, "#ffc34500");
    ctx.fillStyle = glow;
    dot(ctx, x, y, 58);
    ctx.fillStyle = "#fff8cf";
    dot(ctx, x, y, 12);
    ctx.fillRect(x - 26, y - 2, 52, 4);
    ctx.fillRect(x - 2, y - 26, 4, 52);
  }
  ctx.restore();
  if (highlight !== null) {
    const { x, y } = stars[highlight];
    ctx.strokeStyle = "#aafcff";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(x, y, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#aafcff";
    dot(ctx, x, y, 16);
  }
  ctx.textAlign = "center";
  ctx.font = '52px "Songti SC", serif';
  ctx.fillStyle = "#ffe3a4";
  ctx.fillText(preview ? "示例 · 鲸游" : name.value.trim() || "无名星座", 720, 1360, 1250);
  if (showCursor) {
    ctx.strokeStyle = "#91f2ff";
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, 32, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function showPlayer() {
  const playing = Boolean(stopPlayback);
  play.firstElementChild.textContent = playing ? "■" : "▶";
  play.lastElementChild.textContent = playing ? "停止演奏" : stars.length ? "演奏星谱" : "试听示例《鲸游》";
  tempo.disabled = playing;
}

function finish(complete = false) {
  if (!complete) stopPlayback?.();
  stopPlayback = null;
  sounding = null;
  progress.value = complete ? 1 : 0;
  note.textContent = complete ? "演奏完毕" : "";
  showPlayer();
  draw();
}

function invalidateLink() {
  message.textContent = "";
  url.hidden = true;
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
}

function refresh(lifted = false) {
  finish();
  lift.disabled = undo.disabled = clear.disabled = save.disabled = share.disabled = !stars.length;
  lift.setAttribute("aria-pressed", String(lifted));
  status.textContent = stars.length ? stars.length + " 颗星" + (lifted ? " · 下一颗将单独起笔" : "") : "点一下夜空，开始自己的星谱。";
  if (stars.length) note.textContent = noteName(stars.at(-1));
}

function place() {
  invalidateLink();
  stars.push({ ...cursor, start: !stars.length || lift.getAttribute("aria-pressed") === "true" });
  refresh();
}

function playError() {
  finish();
  message.textContent = "浏览器未能播放声音，请允许音频后重试。";
}

play.onclick = () => {
  if (stopPlayback) return finish();
  if (!stars.length) {
    stars.push(...whale);
    name.value ||= "鲸游";
    invalidateLink();
    refresh();
    message.textContent = "可以接着画，也可以清空示例，重新落星。";
  }
  note.textContent = "";
  progress.value = 0;
  try {
    stopPlayback = playScore(stars, Number(tempo.value), (id, beat, total) => {
      sounding = id;
      note.textContent = id === null ? "休止一拍" : (id + 1) + " / " + stars.length + " · " + noteName(stars[id]);
      progress.value = (beat + 1) / total;
      draw();
    }, () => finish(true), playError);
    showPlayer();
  } catch { playError(); }
};

function move(x, y) {
  cursor.x = Math.max(32, Math.min(1408, Math.round(x)));
  cursor.y = Math.max(32, Math.min(1090, Math.round(y)));
}

canvas.addEventListener("click", event => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  if (y > 1120) {
    message.textContent = "请在山脊上方的夜空落星。";
    return;
  }
  keyboard = false;
  move(x, y);
  place();
});
canvas.addEventListener("focus", () => { keyboard = true; draw(); });
canvas.addEventListener("blur", () => { keyboard = false; draw(); });
canvas.addEventListener("keydown", event => {
  const steps = { ArrowUp: [0, -24], ArrowDown: [0, 24], ArrowLeft: [-24, 0], ArrowRight: [24, 0] };
  const step = steps[event.key];
  if (!step && event.key !== " " && event.key !== "Enter") return;
  event.preventDefault();
  keyboard = true;
  if (!step) return place();
  move(cursor.x + step[0], cursor.y + step[1]);
  draw();
});
name.addEventListener("input", () => { invalidateLink(); draw(); });
tempo.onchange = () => { invalidateLink(); finish(); };
lift.onclick = () => refresh(lift.getAttribute("aria-pressed") !== "true");
undo.onclick = () => {
  invalidateLink();
  const removed = stars.pop();
  refresh(Boolean(stars.length && removed.start));
};
save.onclick = () => {
  draw(false, null);
  const link = document.createElement("a");
  link.download = "缀星.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
  draw();
};

clear.onclick = () => {
  if (!confirm("清空这张星谱，重新开始？")) return;
  invalidateLink();
  stars.length = 0;
  name.value = "";
  refresh();
};

share.onclick = async () => {
  try {
    url.value = scoreLink(stars, name.value, tempo.value);
  } catch (error) {
    message.textContent = error.message;
    return;
  }
  const link = url.value;
  try {
    await navigator.clipboard.writeText(link);
    message.textContent = "已复制链接，朋友打开后就能听，也能接着画。";
  } catch {
    url.hidden = false;
    url.select();
    message.textContent = "请手动复制下方链接，分享给朋友。";
  }
};

function openScore() {
  if (!location.hash) return refresh();
  const score = readScore(location.hash);
  if (!score) {
    refresh();
    message.textContent = "星谱链接不完整。可以在夜空中画一张新星谱。";
    return;
  }
  stars.splice(0, stars.length, ...score.stars);
  name.value = score.name;
  tempo.value = score.tempo;
  url.hidden = true;
  refresh();
  message.textContent = "收到一张星谱。按下演奏，或接着画一段。";
}
window.addEventListener("hashchange", openScore);
window.addEventListener("pagehide", () => finish());
openScore();
