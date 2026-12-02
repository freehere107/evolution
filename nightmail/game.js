import { drawPostcard } from "./postcard.js";

const stations = [
  ["邮局",10,51], ["井台",27,15], ["榕树",44,48], ["石桥",29,79],
  ["灯塔",67,13], ["盐仓",68,78], ["船坞",91,48]
];
const roads = [
  [0,1,2],[0,2,3],[0,3,2],[1,2,1],[1,4,4],[2,4,2],
  [2,5,3],[2,3,2],[3,5,3],[4,6,2],[5,6,2],[4,5,2]
];
const shifts = [
  {stops:[1,4], budget:12},
  {stops:[3,5,6], budget:15},
  {stops:[1,4,5,6], budget:15}
];
const map = document.querySelector("#stations");
const letters = document.querySelector("#letters");
const report = document.querySelector("#report");
const exits = document.querySelector("#exits");
const shiftInput = document.querySelector("#shift");
const again = document.querySelector("#again");
let place, remaining, waiting, message, journey;
const postcard = document.querySelector("#postcard");
const dedication = document.querySelector("#dedication");
const souvenir = document.querySelector("#souvenir");

function refreshPostcard() {
  const shift = shifts[shiftInput.selectedIndex];
  drawPostcard(souvenir, {
    stations, roads, journey, stops: shift.stops,
    shift: shiftInput.selectedOptions[0].textContent,
    cost: shift.budget - remaining, note: dedication.value.trim()
  });
}

dedication.oninput = refreshPostcard;
document.querySelector("#download-card").onclick = () => {
  const download = document.createElement("a");
  download.download = "夜邮-" + shiftInput.selectedOptions[0].textContent + "-邮路明信片.png";
  download.href = souvenir.toDataURL("image/png");
  download.click();
};

const canvas = document.querySelector("#routes");
const ctx = canvas.getContext("2d");
for (const [a,b,cost] of roads) {
  const [,ax,ay] = stations[a], [,bx,by] = stations[b];
  ctx.strokeStyle = "#74909b"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ax*6.6,ay*4); ctx.lineTo(bx*6.6,by*4); ctx.stroke();
  const x=(ax+bx)*3.3, y=(ay+by)*2;
  ctx.fillStyle="#1c3444"; ctx.fillRect(x-8,y-10,16,20);
  ctx.fillStyle="#e1e8e1"; ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.font="19px sans-serif"; ctx.fillText(cost,x,y+1);
}
stations.forEach(([name,x,y]) => {
  const label=document.createElement("span");
  label.textContent=name; label.style.left=x+"%"; label.style.top=y+"%";
  map.append(label);
});

function start() {
  const shift=shifts[shiftInput.selectedIndex];
  journey = [0];
  dedication.value = "";
  place=0; remaining=shift.budget; waiting=new Set(shift.stops);
  message="邮车从邮局出发。";
  render();
}

function render() {
  stations.forEach((_,i) => {
    map.children[i].className="station"+(waiting.has(i)?" parcel":"")+(place===i?" here":"");
  });
  letters.replaceChildren();
  for (const stop of shifts[shiftInput.selectedIndex].stops) {
    const row=document.createElement("li");
    const delivered=!waiting.has(stop);
    row.textContent=stations[stop][0]+(delivered?" ✓":" · 待投");
    if(delivered) row.className="done";
    letters.append(row);
  }
  document.querySelector("#time").textContent=remaining;
  const finished=waiting.size===0 && place===0;
  again.hidden=!finished;
  postcard.hidden = !finished;
  if (finished) refreshPostcard();
  exits.replaceChildren();
  let canMove=false;
  if (!finished) for (const [a,b,cost] of roads) {
    if(a!==place && b!==place) continue;
    const next=a===place?b:a;
    const choice=document.createElement("button");
    choice.textContent=stations[next][0]+" · "+cost+" 格";
    choice.disabled=cost>remaining;
    if(!choice.disabled) canMove=true;
    choice.onclick=() => {
      place=next; remaining-=cost;
      journey.push(next);
      const delivered=waiting.delete(place);
      message="抵达"+stations[place][0]+(delivered?"，信件已投递。":"。");
      if(!waiting.size && place!==0) message+="信已送完，请返回邮局。";
      render();
    };
    exits.append(choice);
  }
  report.textContent=finished ? "准时收班！所有信件已投递，邮车已返回邮局。" :
    canMove ? message : "本班未能及时回站。重开本班，试试另一条邮路。";
}

shiftInput.onchange=start;
document.querySelector("#restart").onclick=start;
again.onclick=() => { shiftInput.selectedIndex=(shiftInput.selectedIndex+1)%shifts.length; start(); };
start();
