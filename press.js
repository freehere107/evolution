const palette = [
  {name:"朱砂", inks:["#eb4934","#263c4d"]},
  {name:"苔绿", inks:["#94ae46","#185653"]},
  {name:"暮紫", inks:["#e58968","#614f88"]},
];
const initial = [0,5,12,3, 10,1,6,13, 4,11,0,7, 14,3,8,1];
const paper = "#fff9e8";
const canvas = document.querySelector(".printing canvas");
const ctx = canvas.getContext("2d");
let turns = [...initial];
let color = 0;
let target = null;
let moves = 0;
let studioDraft = null;

function rotate(code, steps = 1) {
  return code - code % 4 + (code + steps) % 4;
}
function drawTile(index) {
  const code = turns[index];
  const motif = Math.floor(code / 4);
  const [a,b] = palette[color].inks;
  ctx.save();
  ctx.translate((index % 4 + .5) * 300, (Math.floor(index / 4) + .5) * 300);
  ctx.rotate((code % 4) * Math.PI / 2);
  ctx.translate(-150,-150);
  ctx.beginPath();
  ctx.rect(0,0,300,300);
  ctx.clip();
  ctx.fillStyle = motif % 2 ? b : paper;
  ctx.fillRect(0,0,300,300);
  ctx.fillStyle = a;
  if (motif === 0 || motif === 1) {
    for (let r = 300; r > 0; r -= 60) {
      ctx.beginPath();
      ctx.arc(0,0,r,0,Math.PI/2);
      ctx.lineTo(0,0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = ctx.fillStyle === a ? (motif ? paper : b) : a;
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.lineTo(300,0);
    ctx.lineTo(0,300);
    ctx.fill();
    ctx.fillStyle = motif === 2 ? b : paper;
    ctx.beginPath();
    ctx.arc(300,300,150,Math.PI,1.5*Math.PI);
    ctx.lineTo(300,300);
    ctx.fill();
  }
  ctx.restore();
}
const grid = document.querySelector("#grid");
for (let i=0; i<16; i++) {
  const button = document.createElement("button");
  button.setAttribute("aria-label", "旋转第 " + (Math.floor(i/4)+1) + " 行第 " + (i%4+1) + " 列图块");
  button.onclick = () => {
    turns[i] = rotate(turns[i]);
    drawTile(i);
    if (target) {
      moves += 1;
      updateProgress();
    }
  };
  grid.append(button);
}
const inks = document.querySelector("#inks");
palette.forEach(({name,inks:colors},index) => {
  const choice = document.createElement("button");
  choice.className = "ink";
  const sample = document.createElement("span");
  sample.className = "swatch";
  sample.style.background = 'linear-gradient(90deg,' + colors[0] + ' 50%,' + colors[1] + ' 50%)';
  choice.append(sample, name);
  choice.onclick = () => { color = index; render(); };
  inks.append(choice);
});
function render() {
  turns.forEach((_,i) => drawTile(i));
  [...inks.children].forEach((b,i) => b.setAttribute("aria-pressed",String(i === color)));
  document.querySelector("#caption").textContent = palette[color].name + " / 双色综合版";
}
document.querySelector("#shuffle").onclick = () => {
  turns = turns.map(() => Math.floor(Math.random()*16));
  render();
};
document.querySelector("#save").onclick = () => {
  const link = document.createElement("a");
  link.download = "折印-" + palette[color].name + ".png";
  link.href = canvas.toDataURL("image/png");
  link.click();
};

function updateProgress() {
  const remaining = turns.filter((code, i) => code !== target[i]).length;
  const progress = document.querySelector("#progress");
  progress.textContent = remaining ? "还有 " + remaining + " 块待复刻 · " + moves + " 步" : "复刻完成 · 共 " + moves + " 步";
  progress.classList.toggle("solved", remaining === 0);
  [...grid.children].forEach(button => { button.disabled = remaining === 0; });
}

function readLocation() {
  const match = /^#p1-([0-2])([0-9a-f]{16})$/.exec(location.hash);
  document.querySelector("#studio").hidden = !!match;
  document.querySelector("#challenge").hidden = !match;
  document.querySelector("#mode-title").textContent = match ? "复刻挑战" : "双色版画台";
  document.querySelector("#notice").textContent = "";
  document.querySelector("#manual-link").hidden = true;
  if (!match) {
    if (studioDraft) ({turns, color} = studioDraft);
    else if (target) turns = [...target];
    target = null;
    studioDraft = null;
    [...grid.children].forEach(button => { button.disabled = false; });
    render();
    return;
  }
  color = Number(match[1]);
  target = Array.from(match[2], digit => parseInt(digit, 16));
  turns = [...target];
  render();
  const proof = document.querySelector("#reference");
  proof.getContext("2d").drawImage(canvas, 0, 0, proof.width, proof.height);
  // Offset one tile per row so everyone opening this link starts with the same puzzle.
  for (let row = 0; row < 4; row++) {
    const start = row * 4;
    const column = (target[start] + target[start + 2] + row) % 4;
    const i = start + column;
    turns[i] = rotate(target[i], 1 + target[start + 1] % 3);
  }
  moves = 0;
  render();
  updateProgress();
}

document.querySelector("#make").onclick = () => {
  studioDraft = {turns:[...turns], color};
  location.hash = "p1-" + color + turns.map(n => n.toString(16)).join("");
};
document.querySelector("#leave").onclick = () => { location.hash = ""; };
document.querySelector("#share").onclick = async () => {
  const link = new URL(location.pathname, location.origin);
  link.hash = location.hash;
  try {
    await navigator.clipboard.writeText(link.href);
    document.querySelector("#notice").textContent = "挑战链接已复制";
  } catch {
    const field = document.querySelector("#challenge-url");
    document.querySelector("#manual-link").hidden = false;
    field.value = link.href;
    field.select();
  }
};
window.addEventListener("hashchange", readLocation);
readLocation();
