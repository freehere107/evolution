import { flowerLink, sample } from "./vase.js";
import { shapes, glazes, center, top, height, paint, bandPosition, postcard } from "./pottery.js";

const el = id => document.getElementById(id);
const canvas = el("wheel");
const form = el("studio");
const state = { radii: [...shapes[0].radii], glaze: 0, bands: [], fired: false };
const levels = ["口沿", "颈部", "肩部", "上腹", "下腹", "胫部", "圈足"];
const knobs = [];
let tool = "shape";
let activePointer = null;
let frame;
let print;
let shapeIndex = 0;

function redraw() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => paint(canvas, state));
  knobs.forEach((knob, i) => {
    knob.style.left = (center + state.radii[i]) * 100 / canvas.width + "%";
    knob.setAttribute("aria-valuenow", state.radii[i]);
  });
  el("undo").disabled = !state.bands.length;
}

function changeRadius(index, radius) {
  state.radii[index] = Math.round(Math.min(300, Math.max(48, radius)));
  el("status").textContent = levels[index] + "已调整。";
  redraw();
}

function pointerOnCanvas(event) {
  const box = canvas.getBoundingClientRect();
  return [(event.clientX - box.left) * canvas.width / box.width,
          (event.clientY - box.top) * canvas.height / box.height];
}

levels.forEach((label, i) => {
  const knob = document.createElement("button");
  knob.className = "knob";
  knob.type = "button";
  knob.setAttribute("role", "slider");
  knob.setAttribute("aria-label", label + "宽度");
  knob.setAttribute("aria-valuemin", 48);
  knob.setAttribute("aria-valuemax", 300);
  knob.style.top = (top + i * height / (levels.length - 1)) * 100 / canvas.height + "%";
  knob.onpointerdown = event => {
    if (activePointer || event.button !== 0) return;
    knob.setPointerCapture(event.pointerId);
    activePointer = { id: event.pointerId, x: pointerOnCanvas(event)[0], radius: state.radii[i] };
  };
  knob.onpointermove = event => {
    if (activePointer?.id !== event.pointerId) return;
    changeRadius(i, activePointer.radius + pointerOnCanvas(event)[0] - activePointer.x);
  };
  knob.onlostpointercapture = () => { activePointer = null; };
  knob.onkeydown = event => {
    const move = { ArrowLeft: -5, ArrowRight: 5, ArrowUp: 5, ArrowDown: -5 };
    if (event.key in move) {
      event.preventDefault();
      changeRadius(i, state.radii[i] + move[event.key]);
    }
  };
  knobs.push(knob);
  el("handles").append(knob);
});

function options(container, list, choose) {
  list.forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.name;
    button.setAttribute("aria-pressed", String(index === 0));
    if (item.tone) button.style.setProperty("--tone", item.tone);
    button.onclick = () => {
      for (const other of el(container).children) other.setAttribute("aria-pressed", String(button === other));
      choose(index);
      redraw();
    };
    el(container).append(button);
  });
}

options("shapes", shapes, index => {
  shapeIndex = index;
  state.radii = [...shapes[index].radii];
  chooseTool("shape");
  el("status").textContent = "已换用" + shapes[index].name + "器形。";
});
options("glazes", glazes, index => {
  state.glaze = index;
  el("status").textContent = "已换成" + glazes[index].name + "釉。";
});

function chooseTool(next) {
  tool = next;
  for (const button of document.querySelectorAll("[data-tool]")) {
    button.setAttribute("aria-pressed", String(button.dataset.tool === next));
  }
  const shaping = tool === "shape";
  el("handles").hidden = !shaping;
  canvas.style.cursor = shaping ? "default" : "crosshair";
  canvas.tabIndex = shaping ? -1 : 0;
  el("guide").textContent = shaping ? "左右拖动圆点，捏出器形。也可用方向键微调。" :
    "点器身画一圈，或聚焦器身后用上下键定位、空格落笔。";
  el("status").textContent = "";
}

for (const button of document.querySelectorAll("[data-tool]")) {
  button.onclick = () => chooseTool(button.dataset.tool);
}

function addBand(at) {
  if (state.bands.length >= 24) {
    el("status").textContent = "已画满 24 圈，撤回后可以重画。";
    return;
  }
  state.bands.push({ at, ink: tool, width: tool === "ivory" ? 10 : 5 });
  el("status").textContent = "已画 " + state.bands.length + " 圈。";
  redraw();
}

canvas.onclick = event => {
  if (tool === "shape" || state.fired) return;
  const at = bandPosition(state.radii, ...pointerOnCanvas(event));
  if (at === null || at < .02 || at > .96) {
    el("status").textContent = "请在口沿与圈足之间的器身上落笔。";
    return;
  }
  addBand(at);
};
let target = 50;
canvas.onkeydown = event => {
  if (tool === "shape" || state.fired) return;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    target = Math.min(95, Math.max(5, target + (event.key === "ArrowUp" ? -5 : 5)));
    el("status").textContent = "从口沿向下 " + target + "% 处。";
  } else if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    addBand(target / 100);
  }
};
el("undo").onclick = () => {
  state.bands.pop();
  el("status").textContent = "已撤回一圈，还剩 " + state.bands.length + " 圈。";
  redraw();
};

form.onsubmit = event => {
  event.preventDefault();
  const title = el("title").value.trim() || "无题";
  const artist = el("artist").value.trim() || "佚名";
  const caption = [glazes[state.glaze].name + "釉", shapes[shapeIndex].name,
    state.bands.length ? state.bands.length + " 道环纹" : "素面"].join(" · ");
  state.fired = true;
  cancelAnimationFrame(frame);
  paint(canvas, state);
  print = postcard(canvas, title, artist, caption);
  el("flowers").href = flowerLink({ ...state, title, artist, stems: sample });
  el("work-title").textContent = title;
  el("credit").textContent = artist + " 作";
  el("summary").textContent = caption;
  form.hidden = true;
  el("handles").hidden = true;
  canvas.tabIndex = -1;
  canvas.style.cursor = "default";
  el("collection").hidden = false;
  el("guide").textContent = "已开窑 · " + title;
  el("status").textContent = "";
  el("save").focus({ preventScroll: true });
  document.querySelector("main").scrollIntoView({ block: "start" });
};
el("save").onclick = () => {
  const download = document.createElement("a");
  download.href = print.toDataURL("image/png");
  download.download = "开窑-" + el("work-title").textContent + ".png";
  download.click();
  el("status").textContent = "已生成 1680 × 2220 的陶器图。";
};
el("again").onclick = () => {
  state.fired = false;
  print = null;
  form.hidden = false;
  el("collection").hidden = true;
  chooseTool("shape");
  redraw();
  knobs[0].focus({ preventScroll: true });
  document.querySelector("main").scrollIntoView({ block: "start" });
};
redraw();
