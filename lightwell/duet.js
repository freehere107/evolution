import {trace} from "./trace.js";

const plates = [
  {name:"交会", rows:[".B....","Us..s.","......","......","Ab....","....V."]},
  {name:"并肩", rows:[".B....","......","..s..U","A.b..V",".sb...","......"]},
  {name:"织梭", rows:["....B.","...b.U","A..sb.","......","...bs.","....V."]},
];
const beams = [
  {key:"warm", name:"暖光", source:"A", destination:"U", direction:[1,0], color:"#ffbe6c"},
  {key:"cold", name:"冷光", source:"B", destination:"V", direction:[0,1], color:"#8ddaf5"},
];
const state = plates.map(({rows}) => ({grid:rows.map(row=>[...row]), moves:0}));
const mirrorPanel = document.querySelector("#mirrors");
const ctx = document.querySelector("canvas").getContext("2d");
const plateSelect = document.querySelector("#plate");
const next = document.querySelector("#next");
let current = 0;
let filter = "both";
for (const [i, plate] of plates.entries()) {
  plateSelect.add(new Option((i+1) + " / " + plate.name, i));
}

function drawBeam(points, beam) {
  ctx.beginPath();
  for (const [i, [x,y]] of points.entries()) {
    if (i === 0) ctx.moveTo(x*120,y*120);
    else ctx.lineTo(x*120,y*120);
  }
  ctx.strokeStyle = beam.color;
  ctx.lineWidth = beam.key === "warm" ? 8 : 5;
  ctx.setLineDash(beam.key === "cold" ? [14,9] : []);
  ctx.stroke();
}

function draw() {
  const {grid, moves} = state[current];
  ctx.fillStyle = "#10202e";
  ctx.fillRect(0,0,720,720);
  ctx.strokeStyle = "#344a56";
  ctx.lineWidth = 2;
  ctx.setLineDash([]);
  ctx.beginPath();
  for (let i=0; i<=6; i++) {
    ctx.moveTo(i*120,0);ctx.lineTo(i*120,720);
    ctx.moveTo(0,i*120);ctx.lineTo(720,i*120);
  }
  ctx.stroke();
  let lit = 0;
  const messages = [];
  for (const beam of beams) {
    const result = trace(grid, beam.source, beam.direction, "ABUV");
    if (filter === "both" || filter === beam.key) drawBeam(result.points,beam);
    const hit = result.end === beam.destination;
    if (hit) lit++;
    const receiver = mirrorPanel.querySelector("[data-tile='" + beam.destination + "']");
    receiver.classList.toggle("lit",hit);
    messages.push(beam.name + (hit ? "已入位" : "未接通"));
  }
  document.querySelector("#meter").textContent = (lit === 2 ? "双光接通" : "接通 " + lit + " / 2") + "　·　调镜 " + moves + " 次";
  document.querySelector("#details").textContent = lit === 2 && current === plates.length-1 ? "最后一块双光盘已点亮。" : messages.join("，") + "。";
  next.hidden = lit !== 2 || current === plates.length-1;
}

function openPlate(index) {
  current = index;
  plateSelect.value = String(index);
  mirrorPanel.replaceChildren();
  const session = state[index];
  session.grid.forEach((row,y) => row.forEach((tile,x) => {
    if (tile === ".") return;
    const location = "第 " + (y+1) + " 行第 " + (x+1) + " 列";
    let element;
    if (tile === "b" || tile === "s") {
      element = document.createElement("button");
      element.className = "mirror";
      const setDirection = () => {
        const up = row[x] === "s";
        element.classList.toggle("up",up);
        element.setAttribute("aria-label",location+"镜片，当前"+(up?"右升":"右降"));
      };
      setDirection();
      element.onclick = () => {
        row[x] = row[x] === "b" ? "s" : "b";
        session.moves++;
        setDirection();
        draw();
      };
    } else {
      const beam = beams.find(b=>b.source===tile || b.destination===tile);
      element = document.createElement("span");
      element.className = "optic " + beam.key;
      element.dataset.tile = tile;
      const source = beam.source === tile;
      if (source) element.textContent = beam.key === "warm" ? "›" : "↓";
      else element.classList.add("receiver");
      element.setAttribute("role","img");
      element.setAttribute("aria-label",location+beam.name+(source?"光源":"接收器"));
    }
    element.style.gridArea = (y+1) + " / " + (x+1);
    mirrorPanel.append(element);
  }));
  draw();
}
plateSelect.onchange = () => openPlate(plateSelect.selectedIndex);
document.querySelector("#filters").onchange = event => { filter = event.target.value; draw(); };
document.querySelector("#reset").onclick = () => {
  state[current] = {grid:plates[current].rows.map(row=>[...row]), moves:0};
  openPlate(current);
};
next.onclick = () => { openPlate(current+1); plateSelect.focus(); };
openPlate(0);
