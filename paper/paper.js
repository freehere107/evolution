const fold = document.querySelector("#fold");
const print = document.querySelector("#print");
const size = document.querySelector("#size");
const undo = document.querySelector("#undo");
const clear = document.querySelector("#clear");
const status = document.querySelector("#status");
const red = "#c42b1e";
const side = print.width / 2;
const sector = document.createElement("canvas");
sector.width = sector.height = side;
const ink = sector.getContext("2d", { willReadFrequently: true });
const output = print.getContext("2d");
const sheet = output.createImageData(print.width, print.height);
const pixels = new Uint32Array(sheet.data.buffer);

// Coordinates run from the centre fold (0,0) to the outer corner (256,256).
let cuts = [
  ["diamond", 0, 0, 28], ["leaf", 72, 30, 36], ["circle", 107, 0, 9],
  ["diamond", 118, 118, 20], ["leaf", 157, 60, 33], ["circle", 161, 104, 10],
  ["diamond", 190, 0, 23], ["leaf", 204, 150, 36], ["circle", 210, 60, 12],
  ["circle", 256, 94, 38], ["diamond", 256, 256, 58], ["circle", 219, 219, 8]
];
const history = [];
let shape = "circle";
let cursor = { x: 136, y: 68 };

function cutShape(ctx, kind, x, y, r, preview = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  if (kind === "circle") {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (kind === "diamond") {
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
  } else {
    ctx.rotate(Math.atan2(y, x));
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -r, r, 0);
    ctx.quadraticCurveTo(0, r, -r, 0);
  }
  ctx.closePath();
  if (preview) ctx.stroke();
  else ctx.fill();
  ctx.restore();
}

function unfold() {
  ink.setTransform(2, 0, 0, 2, 0, 0);
  ink.globalCompositeOperation = "source-over";
  ink.fillStyle = red;
  ink.fillRect(0, 0, 256, 256);
  ink.globalCompositeOperation = "destination-out";
  for (const cut of cuts) cutShape(ink, ...cut);

  // Mirror exact pixels so the diagonal folds have no antialiasing seams.
  const source = new Uint32Array(ink.getImageData(0, 0, side, side).data.buffer);
  const width = print.width;
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const color = source[Math.min(x, y) * side + Math.max(x, y)];
      const left = side - 1 - x;
      const right = side + x;
      const top = (side - 1 - y) * width;
      const bottom = (side + y) * width;
      pixels[top + left] = pixels[top + right] = color;
      pixels[bottom + left] = pixels[bottom + right] = color;
    }
  }
  output.putImageData(sheet, 0, 0);
}

// Rotate the triangular sector so the long diagonal sits along the table.
const scale = 1.4;
function drawFold() {
  const ctx = fold.getContext("2d");
  ctx.clearRect(0, 0, fold.width, fold.height);
  ctx.save();
  ctx.translate(46, 315);
  ctx.rotate(-Math.PI / 4);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(256, 0);
  ctx.lineTo(256, 256);
  ctx.closePath();
  ctx.strokeStyle = "#9c6a5c";
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.clip();
  ctx.drawImage(sector, 0, 0, 256, 256);
  if (cursor) {
    ctx.setLineDash([]);
    ctx.strokeStyle = "#ffc83d";
    ctx.lineWidth = 3;
    cutShape(ctx, shape, cursor.x, cursor.y, Number(size.value), true);
  }
  ctx.restore();
}

function render(message) {
  unfold();
  drawFold();
  undo.disabled = history.length === 0;
  clear.disabled = cuts.length === 0;
  status.textContent = message;
}

function cutHere() {
  if (!cursor) return;
  // Only a fresh sheet needs the previous set of cuts for undo.
  history.push(null);
  cuts.push([shape, cursor.x, cursor.y, Number(size.value)]);
  render("已落刀");
}

function point(event) {
  const rect = fold.getBoundingClientRect();
  const dx = (event.clientX - rect.left) * fold.width / rect.width - 46;
  const dy = (event.clientY - rect.top) * fold.height / rect.height - 315;
  const x = Math.round((dx - dy) / (Math.SQRT2 * scale));
  const y = Math.round((dx + dy) / (Math.SQRT2 * scale));
  return y >= 0 && y <= x && x <= 256 ? { x, y } : null;
}

fold.onpointermove = event => { cursor = point(event); drawFold(); };
fold.onpointerleave = () => { cursor = null; drawFold(); };
fold.onclick = event => {
  cursor = point(event);
  if (cursor) cutHere();
  else { status.textContent = "请在三角形内落刀"; drawFold(); }
};
fold.onfocus = () => { cursor ??= { x: 136, y: 68 }; drawFold(); };
fold.onkeydown = event => {
  cursor ??= { x: 136, y: 68 };
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    cutHere();
    return;
  }
  const steps = {ArrowLeft: [-4,-4], ArrowRight: [4,4], ArrowUp: [4,-4], ArrowDown: [-4,4]};
  if (!steps[event.key]) return;
  event.preventDefault();
  const [dx, dy] = steps[event.key];
  const x = cursor.x + dx;
  const y = cursor.y + dy;
  if (y >= 0 && y <= x && x <= 256) cursor = { x, y };
  drawFold();
};
for (const button of document.querySelectorAll("[data-shape]")) {
  button.onclick = () => {
    shape = button.dataset.shape;
    for (const other of document.querySelectorAll("[data-shape]")) {
      other.setAttribute("aria-pressed", String(other === button));
    }
    drawFold();
  };
}
size.oninput = drawFold;
undo.onclick = () => {
  const previousSheet = history.pop();
  if (previousSheet) cuts = previousSheet;
  else cuts.pop();
  render("已撤回");
};
clear.onclick = () => { history.push(cuts); cuts = []; render("新纸已铺好"); };
document.querySelector("#save").onclick = () => {
  const link = document.createElement("a");
  link.download = "花窗.png";
  link.href = print.toDataURL("image/png");
  link.click();
};
render("金色是落刀位置");
