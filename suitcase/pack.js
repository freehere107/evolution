import { routes as regularTrips, absoluteCells, boardCells, fits, completion, restore } from "./puzzle.js";
import { drawFabric, drawPostcard, drawTag } from "./art.js";
import { readMail } from "./mail.js";

const mail = readMail(location.hash);
const routes = mail ? [mail.route] : regularTrips;
const el = id => document.getElementById(id);
const size = 112;
const storagePrefix = "evolution-suitcase-v1/";
let routeIndex, route, packed, turns, selected, hovered, hint, focusIndex;

// Keep the most recently opened mail in a single slot, separate from all three regular trips.
const mailStorage = "evolution-suitcase-mail-v1";
function readMailProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(mailStorage));
    if (saved?.address === location.hash) return saved;
  } catch { /* storage is optional */ }
  return { address: location.hash };
}
const mailProgress = mail ? readMailProgress() : null;

function read(key) {
  if (mailProgress) return mailProgress[key];
  try { return JSON.parse(localStorage.getItem(storagePrefix + key)); } catch { return null; }
}
const earned = routes.map((_, index) => read("tag/"+index) === true);
function write(key, value) {
  if (mailProgress) {
    mailProgress[key] = value;
    try { localStorage.setItem(mailStorage, JSON.stringify(mailProgress)); } catch { /* optional */ }
    return;
  }
  try { localStorage.setItem(storagePrefix + key, JSON.stringify(value)); } catch { /* Play continues without storage. */ }
}
const say = message => { el("feedback").textContent = message; };
const done = () => packed.every(Boolean);
const spot = index => ({ x: index % route.width, y: Math.floor(index / route.width) });
const cellIndex = at => at.y * route.width + at.x;

function openRoute(index) {
  routeIndex = index; route = routes[index];
  packed = restore(route, read("case/"+index));
  turns = route.pieces.map((piece,id) => packed[id]?.turn ?? piece.start);
  selected = packed.findIndex(at => at === null);
  if (done() && !earned[index]) { earned[index]=true;write("tag/"+index,true); }
  hint = null; hovered = null; focusIndex = 0;
  write("route", index);
  drawPostcard(el("postcard"), mail?.scene ?? index);
  el("destination").textContent = route.subtitle;
  el("measure").textContent = route.width+" × "+route.height+" 格";
  const board = el("board");
  board.style.aspectRatio = route.width+"/"+route.height;
  el("cloth").width = route.width*size; el("cloth").height = route.height*size;
  const squares = el("squares");
  squares.replaceChildren();
  squares.style.gridTemplateColumns = "repeat("+route.width+",1fr)";
  squares.style.gridTemplateRows = "repeat("+route.height+",1fr)";
  for (let n=0;n<route.width*route.height;n++) {
    const button = document.createElement("button");
    button.type = "button"; button.className = "square"; button.tabIndex = n ? -1 : 0;
    button.addEventListener("click", () => act(n));
    button.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") { hovered=n; paint(); } });
    button.addEventListener("focus", () => { setFocus(n); hovered=n; paint(); });
    button.addEventListener("keydown", event => {
      const {x,y}=spot(n);
      const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if (moves[event.key]) {
        event.preventDefault();
        const [dx,dy]=moves[event.key];
        const nx=Math.max(0, Math.min(route.width-1,x+dx)), ny=Math.max(0,Math.min(route.height-1,y+dy));
        squares.children[ny*route.width+nx].focus();
      } else if (event.key.toLowerCase()==="r") {event.preventDefault(); rotateSelected();}
    });
    squares.append(button);
  }
  const tray = el("pieces");
  tray.replaceChildren();
  for (const piece of route.pieces) {
    const button = document.createElement("button"); button.type="button";button.className="item";
    const icon = document.createElement("canvas"); icon.width=120;icon.height=90;icon.setAttribute("aria-hidden","true");
    const label = document.createElement("span");label.append(piece.name,document.createElement("small"));
    button.append(icon,label);button.addEventListener("click",()=>choose(piece.id));tray.append(button);
  }
  say(done() ? "箱子已合上，行李签已备好。" : "先放"+route.pieces[selected].name+"，或从清单选一件。");
  render();
}

function setFocus(n) {
  const cells=el("squares").children;
  cells[focusIndex].tabIndex=-1;focusIndex=n;cells[n].tabIndex=0;
}

function choose(id) {
  hint=null;hovered=null;selected=id;
  if(packed[id]){
    turns[id]=packed[id].turn;packed[id]=null;
    write("case/"+routeIndex,packed);
  }
  say("已拿起"+route.pieces[id].name+"，可旋转或点格子放下。");
  render();
}

function rotateSelected(){
  if(selected<0) return;
  hint=null;turns[selected]=(turns[selected]+1)%4;
  say(route.pieces[selected].name+"已顺时针旋转。");render();
}

function act(n) {
  const board=boardCells(route,packed);
  setFocus(n);
  if(board[n]!==null) { choose(board[n]); return; }
  if(selected<0) return;
  const at={...spot(n),turn:turns[selected]}, piece=route.pieces[selected];
  if(!fits(route,board,piece,at)){
    say(piece.name+"放不下。换个落点，或旋转物件。");
    hovered=n;paint();return;
  }
  packed[selected]=at;
  selected=packed.findIndex(position=>!position);
  hint=null;hovered=null;
  if(done()){
    earned[routeIndex]=true;write("tag/"+routeIndex,true);
    say("合箱！"+route.name+"站的行李签已备好。");
  } else {
    say(piece.name+"已装好。下一件是"+route.pieces[selected].name+"。");
  }
  write("case/"+routeIndex,packed);
  render();
  if(done()) el("receipt").scrollIntoView({block:"nearest"});
}

function requestHint() {
  if(done()) return;
  const solution = completion(route, packed);
  hovered=null;
  if(solution){
    const id=selected>=0 ? selected : packed.findIndex(at=>!at);
    const at=solution[id];
    selected=id;turns[id]=at.turn;hint={id,at};
    say("已转好"+route.pieces[id].name+"，点第 "+(at.y+1)+" 行第 "+(at.x+1)+" 列的十字格。");
    setFocus(cellIndex(at));
  } else {
    let id=packed.findIndex((at,i)=>at && completion(route, packed.map((p,j)=>i===j?null:p)));
    if(id<0) id=packed.findIndex((at,i)=>at && !absoluteCells(route.pieces[i],at).every(([x,y])=>
      absoluteCells(route.pieces[i],route.pieces[i].home).some(([a,b])=>x===a&&y===b)));
    if(id<0) return;
    hint={id,remove:true};
    say("照现在的位置装不完。先取回"+route.pieces[id].name+"，再看提示。");
    setFocus(cellIndex(packed[id]));
  }
  render();
}

function ghost(ctx, piece, at, color, mark) {
  const cells=absoluteCells(piece,at);
  ctx.save();ctx.fillStyle=color;ctx.strokeStyle=mark?"#82512a":"#49594d";
  ctx.lineWidth=2.8;ctx.setLineDash([7,5]);
  for(const [x,y] of cells){
    ctx.fillRect(x*size,y*size,size,size);
    ctx.strokeRect(x*size+4,y*size+4,size-8,size-8);
  }
  if(mark) {
    const xx=(at.x+.5)*size, yy=(at.y+.5)*size;
    ctx.setLineDash([]);ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(xx-13,yy);ctx.lineTo(xx+13,yy);ctx.moveTo(xx,yy-13);ctx.lineTo(xx,yy+13);ctx.stroke();
  }
  ctx.restore();
}

function paint(){
  const canvas=el("cloth"), ctx=canvas.getContext("2d"), board=boardCells(route,packed);
  ctx.fillStyle="#e9dfc7";ctx.fillRect(0,0,canvas.width,canvas.height);
  for (let n=0;n<board.length;n++){
    const {x,y}=spot(n);
    ctx.fillStyle=(x+y)%2?"#e6dcc3":"#ede4cf";ctx.fillRect(x*size,y*size,size,size);
    ctx.fillStyle="#a99a7b";ctx.beginPath();ctx.arc((x+.5)*size,(y+.5)*size,2.6,0,2*Math.PI);ctx.fill();
    ctx.lineWidth=1.5;ctx.strokeStyle="#c6b99a";ctx.strokeRect(x*size+.75,y*size+.75,size-1.5,size-1.5);
  }
  packed.forEach((at,id)=>{if(at) drawFabric(ctx,absoluteCells(route.pieces[id],at),size,route.pieces[id]);});
  if(hint?.remove) ghost(ctx,route.pieces[hint.id],packed[hint.id],"rgba(155,63,43,.26)",true);
  else if(hint) ghost(ctx,route.pieces[hint.id],hint.at,"rgba(208,160,62,.30)",true);
  else if(hovered!==null && selected>=0 && board[hovered]===null){
    const at={...spot(hovered),turn:turns[selected]}, piece=route.pieces[selected];
    ghost(ctx,piece,at,fits(route,board,piece,at)?"rgba(72,113,84,.24)":"rgba(173,74,53,.23)",false);
  }
}

function render(){
  const board=boardCells(route,packed);
  el("count").textContent=packed.filter(Boolean).length+" / "+packed.length+" 件入箱";
  for(const [n,button] of [...el("squares").children].entries()) {
    const {x,y}=spot(n), id=board[n];
    const hintAt = hint && (hint.remove ? packed[hint.id] : hint.at);
    button.setAttribute("aria-label","第 "+(y+1)+" 行第 "+(x+1)+" 列，"+(id===null?"空格":route.pieces[id].name+"，取回")+(hintAt && n===cellIndex(hintAt)?"，提示位置":""));
  }
  for(const piece of route.pieces){
    const id=piece.id, button=el("pieces").children[id], canvas=button.firstChild;
    button.setAttribute("aria-pressed", String(selected===id));button.dataset.packed=String(!!packed[id]);
    button.setAttribute("aria-label",piece.name+"，"+(packed[id]?"已装，取回":selected===id?"已选":"待装"));
    button.querySelector("small").textContent=packed[id]?" 已装":"";
    const ctx=canvas.getContext("2d"), cells=piece.forms[turns[id]];
    const w=Math.max(...cells.map(([x])=>x))+1, h=Math.max(...cells.map(([,y])=>y))+1;
    const unit=Math.min(30,106/w,78/h);
    ctx.clearRect(0,0,120,90);ctx.save();ctx.translate((120-unit*w)/2,(90-unit*h)/2);
    drawFabric(ctx,cells,unit,piece,true);ctx.restore();
  }
  for(const [i,b] of [...el("trips").children].entries()){
    b.setAttribute("aria-pressed",String(i===routeIndex));
    b.querySelector("small").textContent=routes[i].code+(earned[i]?" ✓":"");
  }
  el("rotate").disabled=selected<0;el("hint").disabled=done();
  el("restart").disabled=!packed.some(Boolean);el("receipt").hidden=!earned[routeIndex];
  if(earned[routeIndex]){
    drawTag(el("ticket"),route,mail?.scene ?? routeIndex,mail?.note);
    el("ticket-title").textContent=route.name+"站行李签";
    el("arrival").textContent=mail ? (mail.note || "这只行李箱已签收。") : "已收齐 "+earned.filter(Boolean).length+" / 3 张行李签";
    el("next").hidden=!!mail;
    if (!mail) el("next").textContent=routeIndex<routes.length-1?"前往"+routes[routeIndex+1].name+"站 →":"返回海盐站 →";
  }
  paint();
}

routes.forEach((trip,index)=>{
  const button=document.createElement("button");button.type="button";
  const name=document.createElement("strong");name.textContent=trip.name+"站";
  button.append(name,document.createElement("small"));button.addEventListener("click",()=>openRoute(index));el("trips").append(button);
});
el("squares").addEventListener("pointerleave",()=>{hovered=null;paint();});
el("squares").addEventListener("focusout",()=>{hovered=null;paint();});
el("rotate").addEventListener("click",rotateSelected);
el("hint").addEventListener("click",requestHint);
el("restart").addEventListener("click",()=>{
  if(!window.confirm("重新整理这只箱子？已领到的行李签会保留。")) return;
  write("case/"+routeIndex,null);openRoute(routeIndex);
});
el("next").addEventListener("click",()=>{openRoute((routeIndex+1)%routes.length);el("trips").scrollIntoView({block:"start"});});
el("download").addEventListener("click",()=>{
  if(!earned[routeIndex]) return;
  const link=document.createElement("a");link.download="合箱-"+route.name+"站.png";
  link.href=el("ticket").toDataURL("image/png");link.click();
});
if (mail) {
  el("classic").hidden = false;
  el("source").textContent = "朋友寄来的行李箱";
  el("trips").hidden = true;
  document.querySelector(".mast p").textContent = "为" + mail.name + "站重新装好这四件行李，拆开你的行李签。";
  document.title = mail.name + "站 · 合箱";
} else if (location.hash.startsWith("#case1")) {
  el("link-warning").hidden = false;
  el("link-warning").textContent = "这张寄箱链接不完整，可以请寄件人重发，或先玩下面的三站旅行。";
}
// A second letter opened in the same tab must use its own pieces and progress.
window.addEventListener("hashchange", () => location.reload());
const last=read("route");
openRoute(Number.isInteger(last) && last>=0 && last<routes.length ? last : 0);
