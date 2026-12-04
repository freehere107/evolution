import { animatedGif } from "./gif.js";
import { readShare, shareHash } from "./relay.js";

const side = 12;
const limit = 12;
const page = "#ffdeb6";
const ink = "#203cdb";
const $ = id => document.getElementById(id);
const board = $("board");
const strip = $("strip");
const frames = [];
let current = 0;
let brush = 1;
let timer = null;
let stroke = null;

// A bird with three wing positions makes the first flip immediately visible.
for (const wings of [
  ["#.........#",".##.....##.","...##.##...",".....#....."],
  ["...........","...........","####...####","....###...."],
  ["...........","....###....","..##...##..","##.......##"],
]) {
  const frame = new Uint8Array(side * side);
  wings.forEach((row,y) => Array.from(row).forEach((mark,x) => { frame[(y+4)*side+x] = Number(mark === "#"); }));
  frames.push(frame);
}

function thumbnail(canvas, frame) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = page;
  ctx.fillRect(0,0,side,side);
  ctx.fillStyle = ink;
  frame.forEach((on,i) => { if (on) ctx.fillRect(i%side,Math.floor(i/side),1,1); });
}

function refresh() {
  frames[current].forEach((on,i) => board.children[i].setAttribute("aria-pressed",String(!!on)));
  [...strip.children].forEach((button,i) => button.setAttribute("aria-current",String(current === i)));
  $("frame-number").textContent = (current + 1) + " / " + frames.length;
  $("clone").disabled = $("blank").disabled = frames.length === limit;
  $("remove").disabled = $("play").disabled = frames.length === 1;
}

function rebuildStrip() {
  clearReceipt();
  strip.replaceChildren();
  frames.forEach((frame,i) => {
    const button = document.createElement("button");
    button.setAttribute("aria-label","选第 " + (i + 1) + " 帧");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    thumbnail(canvas, frame);
    button.append(canvas);
    button.onclick = () => { stop(); current = i; refresh(); };
    strip.append(button);
  });
  refresh();
}

function stop() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "播放";
  $("play").setAttribute("aria-pressed","false");
  board.classList.remove("playing");
}

function clearReceipt() {
  $("manual").hidden = true;
  $("notice").textContent = "";
}

function paint(index) {
  if (frames[current][index] === brush) return;
  clearReceipt();
  frames[current][index] = brush;
  board.children[index].setAttribute("aria-pressed",String(!!brush));
  thumbnail(strip.children[current].firstChild, frames[current]);
}

function point(event) {
  const rect = board.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) * side / rect.width);
  const y = Math.floor((event.clientY - rect.top) * side / rect.height);
  return x >= 0 && x < side && y >= 0 && y < side ? {x,y} : null;
}
board.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  const at = point(event);
  if (!at) return;
  stop();
  stroke = at;
  board.setPointerCapture(event.pointerId);
  paint(at.y*side+at.x);
});
board.addEventListener("pointermove", event => {
  if (!stroke || !event.isPrimary) return;
  const at = point(event);
  if (!at) return;
  const dx = at.x - stroke.x, dy = at.y - stroke.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  for (let n = 1; n <= steps; n++) {
    const x = Math.round(stroke.x + dx*n/steps);
    const y = Math.round(stroke.y + dy*n/steps);
    paint(y*side+x);
  }
  stroke = at;
});
board.addEventListener("lostpointercapture", () => { stroke = null; });

let focusCell = 0;
for (let index=0; index<side*side; index++) {
  const cell = document.createElement("button");
  cell.tabIndex = index === 0 ? 0 : -1;
  const x = index % side, y = Math.floor(index / side);
  cell.setAttribute("aria-label","第 " + (y+1) + " 行第 " + (x+1) + " 列");
  cell.onfocus = () => {
    board.children[focusCell].tabIndex = -1;
    focusCell = index;
    cell.tabIndex = 0;
  };
  cell.onclick = event => { if (event.detail === 0) { stop(); paint(index); } };
  cell.onkeydown = event => {
    const next = {ArrowUp:Math.max(0,y-1)*side+x, ArrowDown:Math.min(side-1,y+1)*side+x,
      ArrowLeft:y*side+Math.max(0,x-1), ArrowRight:y*side+Math.min(side-1,x+1)}[event.key];
    if (next !== undefined) { event.preventDefault(); board.children[next].focus(); }
  };
  board.append(cell);
}
for (const [id, value] of [["pen",1],["eraser",0]]) {
  $(id).onclick = () => {
    brush = value;
    $("pen").setAttribute("aria-pressed",String(brush === 1));
    $("eraser").setAttribute("aria-pressed",String(brush === 0));
  };
}
function insertFrame(frame) {
  stop();
  frames.splice(++current,0,frame);
  rebuildStrip();
}
$("clone").onclick = () => insertFrame(frames[current].slice());
$("blank").onclick = () => insertFrame(new Uint8Array(side*side));
$("remove").onclick = () => {
  stop();
  frames.splice(current,1);
  current = Math.min(current,frames.length-1);
  rebuildStrip();
};
function play() {
  clearInterval(timer);
  timer = setInterval(() => { current = (current+1)%frames.length; refresh(); }, Number($("speed").value)*10);
  $("play").textContent = "暂停";
  $("play").setAttribute("aria-pressed","true");
  board.classList.add("playing");
}
$("play").onclick = () => { if (timer !== null) stop(); else play(); };
$("speed").onchange = () => { clearReceipt(); if (timer !== null) play(); };
$("save").onclick = () => {
  const blob = animatedGif(frames,side,Number($("speed").value),[page,ink]);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "纸动-" + frames.length + "帧.gif";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  $("notice").textContent = "已生成 " + frames.length + " 帧的 GIF。";
};

$("share").onclick = async () => {
  const link = new URL("./", location.href);
  link.hash = shareHash(frames, $("speed").value);
  clearReceipt();
  try {
    await navigator.clipboard.writeText(link.href);
    $("notice").textContent = "接画链接已复制，朋友打开就能继续画。";
  } catch {
    $("manual").hidden = false;
    $("address").value = link.href;
    $("address").select();
    $("notice").textContent = "请手动复制接画链接。";
  }
};

function openRelay() {
  const shared = readShare(location.hash);
  if (!shared) {
    if (location.hash.startsWith("#flip")) {
      $("notice").textContent = "接画链接不完整或版本不支持，请向朋友索取完整链接。";
    }
    return;
  }
  stop();
  frames.splice(0, frames.length, ...shared.frames);
  $("speed").value = shared.delay;
  current = frames.length - 1;
  rebuildStrip();
  $("intro").textContent = "这本画稿由朋友传来。可以直接改画，也可以复制一帧接着画，最多 12 帧。画好后，复制新链接传给下一位。";
}

rebuildStrip();
openRelay();
window.addEventListener("hashchange", openRelay);
