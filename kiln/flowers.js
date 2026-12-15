import { scene, plants, swatch, portrait } from "./botanical.js";
import { glazes } from "./pottery.js";
import { readVase, flowerLink, limit } from "./vase.js";

const el = id => document.getElementById(id);
const canvas = el("bouquet");
const garden = el("garden");
const received = readVase(location.hash);
const vase = received || readVase("");
const draw = scene(vase);
const edits = [];
let selected = vase.stems.length - 1;
let species = 0;
let drag = null;

function clearLink() {
  el("link").hidden = true;
  el("delivery").textContent = "";
}

function remember() {
  if (edits.length >= 80) edits.shift();
  edits.push({ stems: structuredClone(vase.stems), selected });
}

function describe() {
  return glazes[vase.glaze].name + "釉 · " + vase.bands.length + " 道环纹 · " + vase.stems.length + " 枝";
}

function render() {
  clearLink();
  draw(canvas);
  el("undo").disabled = !edits.length;
  el("remove").disabled = selected < 0;
  el("add").disabled = vase.stems.length >= limit;
  el("vessel").textContent = describe();
  while (garden.children.length > vase.stems.length) garden.lastChild.remove();
  vase.stems.forEach(([kind, x, y], i) => {
    const button = garden.children[i] || handle(i);
    button.classList.toggle("selected", i === selected);
    button.setAttribute("aria-label", plants[kind] + "，第 " + (i + 1) + " 枝");
    button.style.left = x / canvas.width * 100 + "%";
    button.style.top = y / (canvas.height * .42) * 100 + "%";
  });
  el("status").textContent = selected < 0 ? "瓶中空着，添一枝花吧。" :
    "已选第 " + (selected + 1) + " 枝 · " + plants[vase.stems[selected][0]] +
    (vase.stems.length === limit ? "，已插满 12 枝。" : "");
}

function position(event) {
  const box = canvas.getBoundingClientRect();
  return [(event.clientX - box.left) * canvas.width / box.width,
          (event.clientY - box.top) * canvas.height / box.height];
}

function place(kind, x, y) {
  return [kind, Math.max(84, Math.min(756, Math.round(x))), Math.max(90, Math.min(532, Math.round(y)))];
}

function handle(i) {
  const button = document.createElement("button");
  button.type = "button";
  button.onpointerdown = event => {
    if (drag || event.button !== 0) return;
    selected = i;
    const [x, y] = position(event);
    const [, sx, sy] = vase.stems[i];
    drag = { id: event.pointerId, dx: x - sx, dy: y - sy, moved: false };
    button.setPointerCapture(event.pointerId);
    render();
  };
  button.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const [x, y] = position(event);
    const next = place(vase.stems[i][0], x - drag.dx, y - drag.dy);
    if (next[1] === vase.stems[i][1] && next[2] === vase.stems[i][2]) return;
    if (!drag.moved) remember();
    drag.moved = true;
    vase.stems[i] = next;
    render();
  };
  button.onlostpointercapture = () => { drag = null; };
  button.onclick = () => { selected = i; render(); };
  button.onkeydown = event => {
    const step = {ArrowUp: [0,-10], ArrowDown: [0,10], ArrowLeft: [-10,0], ArrowRight: [10,0]}[event.key];
    if (!step) return;
    event.preventDefault();
    selected = i;
    remember();
    const [kind, x, y] = vase.stems[i];
    vase.stems[i] = place(kind, x + step[0], y + step[1]);
    render();
  };
  garden.append(button);
  return button;
}

function insert(x, y) {
  if (vase.stems.length >= limit || drag) return;
  remember();
  selected = vase.stems.length;
  vase.stems.push(place(species, x, y));
  render();
}

plants.forEach((name, i) => {
  const button = document.createElement("button");
  const picture = document.createElement("canvas");
  picture.width = 160;
  picture.height = 150;
  picture.setAttribute("aria-hidden", "true");
  swatch(picture, i);
  button.append(picture, name);
  button.setAttribute("aria-pressed", String(i === species));
  button.onclick = () => {
    species = i;
    for (const item of el("species").children) item.setAttribute("aria-pressed", String(item === button));
    el("status").textContent = vase.stems.length === limit ? "已插满 12 枝，取下一枝后可继续。" :
      "已选好" + name + "，点瓶口上方或按「添一枝」。";
  };
  el("species").append(button);
});

garden.onclick = event => {
  if (event.target === garden) insert(...position(event));
};
el("add").onclick = () => {
  // Place the next bloom away from existing flower heads.
  const spots = [];
  for (let y = 120; y <= 480; y += 120) {
    for (let x = 140; x <= 700; x += 140) {
      const space = vase.stems.reduce((d, [, sx, sy]) => Math.min(d, Math.hypot(x - sx, y - sy)), 200);
      spots.push({ x, y, score: space - Math.abs(x - 420) * .15 - Math.abs(y - 240) * .1 });
    }
  }
  const best = spots.sort((a, b) => b.score - a.score)[0];
  insert(best.x, best.y);
};
el("remove").onclick = () => {
  if (drag || selected < 0) return;
  remember();
  vase.stems.splice(selected, 1);
  selected = Math.min(selected, vase.stems.length - 1);
  render();
};
el("undo").onclick = () => {
  if (drag || !edits.length) return;
  const previous = edits.pop();
  vase.stems = previous.stems;
  selected = previous.selected;
  render();
};

for (const field of ["title", "artist"]) {
  el(field).value = vase[field];
  el(field).oninput = () => { vase[field] = el(field).value.trim(); clearLink(); };
}
el("download").onclick = () => {
  const picture = portrait(canvas, vase.title, vase.artist, describe());
  const download = document.createElement("a");
  download.download = "瓶花-" + (vase.title || "无题") + ".png";
  download.href = picture.toDataURL("image/png");
  download.click();
  el("delivery").textContent = "已生成 1680 × 3200 的瓶花画。";
};
el("share").onclick = async () => {
  const href = flowerLink(vase);
  try {
    await navigator.clipboard.writeText(href);
    el("delivery").textContent = "花信链接已复制，朋友可以打开接着插。";
  } catch {
    el("link").hidden = false;
    el("link").value = href;
    el("link").select();
    el("delivery").textContent = "请复制上方的花信链接。";
  }
};
el("warning").hidden = Boolean(received);
window.addEventListener("hashchange", () => location.reload());
render();
