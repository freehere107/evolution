import { drawFabric, drawPostcard } from "./art.js";
import { itemTypes } from "./puzzle.js";
import { issue, mailLink, sample, side } from "./mail.js";

const el = id => document.getElementById(id);
const storageKey = "evolution-suitcase-maker-v1";
const draft = { layout: sample, name: "风铃湾", note: "", scene: 0 };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && /^[0-3]{16}$/.test(saved.layout) && typeof saved.name === "string" &&
      typeof saved.note === "string" && [0, 1, 2].includes(saved.scene)) Object.assign(draft, saved);
} catch { /* The editor also works without local storage. */ }
const history = [];
let ink = 0;
const canvas = el("pattern");
const ctx = canvas.getContext("2d");
const palette = itemTypes.slice(0, 4);
const cellButtons = [];
const inkButtons = [];

function redraw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  palette.forEach(([name, color], id) => {
    const cells = [];
    Array.from(draft.layout).forEach((value, n) => {
      if (Number(value) !== id) return;
      const x = n % side, y = Math.floor(n / side);
      cells.push([x, y]);
      cellButtons[n].setAttribute("aria-label", "第 " + (y + 1) + " 行第 " + (x + 1) + " 列，" + name);
    });
    if (cells.length) drawFabric(ctx, cells, canvas.width / side, { id, color });
    inkButtons[id].setAttribute("aria-pressed", String(ink === id));
    inkButtons[id].textContent = name + " " + cells.length;
  });
  drawPostcard(el("postcard"), draft.scene);
  const problem = issue(draft);
  const check = el("check");
  check.dataset.valid = String(!problem);
  check.textContent = problem || "四件行李都已连好，可以寄出。";
  el("undo").disabled = !history.length;
  const play = el("playtest");
  const url = mailLink(draft, location.href);
  el("copy").disabled = !url;
  play.setAttribute("aria-disabled", String(!url));
  if (url) play.href = url;
  else play.removeAttribute("href");
  el("fallback").hidden = true;
  el("delivery").textContent = "";
  try { localStorage.setItem(storageKey, JSON.stringify(draft)); } catch { /* optional draft */ }
}

palette.forEach(([, color], id) => {
  const button = document.createElement("button");
  button.type = "button";
  button.style.setProperty("--fabric", color);
  button.onclick = () => { ink = id; redraw(); };
  inkButtons.push(button);
  el("inks").append(button);
});

for (let n = 0; n < side * side; n++) {
  const button = document.createElement("button");
  button.type = "button";
  button.onclick = () => {
    if (draft.layout[n] === String(ink)) return;
    history.push(draft.layout);
    draft.layout = draft.layout.slice(0, n) + ink + draft.layout.slice(n + 1);
    redraw();
  };
  button.onkeydown = event => {
    const move = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowDown: [0,1], ArrowUp: [0,-1] }[event.key];
    if (!move) return;
    event.preventDefault();
    const x = Math.max(0, Math.min(side - 1, n % side + move[0]));
    const y = Math.max(0, Math.min(side - 1, Math.floor(n / side) + move[1]));
    cellButtons[y * side + x].focus();
  };
  cellButtons.push(button);
  el("cut-grid").append(button);
}
el("undo").onclick = () => { draft.layout = history.pop(); redraw(); };
for (const [key, id] of [["name", "address"], ["note", "message"], ["scene", "scene"]]) {
  const input = el(id);
  input.value = draft[key];
  input.oninput = () => { draft[key] = key === "scene" ? Number(input.value) : input.value; redraw(); };
}
el("copy").onclick = async () => {
  const url = mailLink(draft, location.href);
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
    el("delivery").textContent = "链接已复制，发给朋友就能拆箱。";
  } catch {
    const field = el("fallback");
    field.value = url;
    field.hidden = false;
    field.select();
    el("delivery").textContent = "请复制下方的挑战链接。";
  }
};
redraw();
