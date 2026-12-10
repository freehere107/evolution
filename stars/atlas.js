const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const name = document.querySelector("#name");
const lift = document.querySelector("#lift");
const undo = document.querySelector("#undo");
const save = document.querySelector("#save");
const status = document.querySelector("#status");
const stars = [];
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
  return sky;
}

const sky = paintSky();
function draw(showCursor = keyboard) {
  ctx.drawImage(sky, 0, 0);
  ctx.strokeStyle = "#ffe09b";
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (const star of stars) {
    if (star.start) ctx.moveTo(star.x, star.y);
    else ctx.lineTo(star.x, star.y);
  }
  ctx.stroke();
  for (const { x, y } of stars) {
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
  ctx.textAlign = "center";
  ctx.font = '52px "Songti SC", serif';
  ctx.fillStyle = "#ffe3a4";
  ctx.fillText(name.value.trim() || "无名星座", 720, 1360, 1250);
  if (showCursor) {
    ctx.strokeStyle = "#91f2ff";
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, 32, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function refresh(lifted = false) {
  lift.disabled = undo.disabled = save.disabled = stars.length === 0;
  lift.setAttribute("aria-pressed", String(lifted));
  status.textContent = stars.length + " 颗星" + (lifted ? " · 下一颗将单独起笔" : "");
  draw();
}

function place() {
  stars.push({ ...cursor, start: !stars.length || lift.getAttribute("aria-pressed") === "true" });
  refresh();
}

function move(x, y) {
  cursor.x = Math.max(32, Math.min(1408, Math.round(x)));
  cursor.y = Math.max(32, Math.min(1090, Math.round(y)));
}

canvas.addEventListener("click", event => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  if (y > 1120) {
    status.textContent = "请在山脊上方的夜空落星。";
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
name.addEventListener("input", () => draw());
lift.onclick = () => refresh(lift.getAttribute("aria-pressed") !== "true");
undo.onclick = () => {
  const removed = stars.pop();
  refresh(Boolean(stars.length && removed.start));
};
save.onclick = () => {
  draw(false);
  const link = document.createElement("a");
  link.download = "缀星.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
  draw();
};
refresh();
