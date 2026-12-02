const plates = [
  {name:"折角", rows:["......","..b.*T","....#.","..*...","S.b.#.","......"]},
  {name:"折返", rows:["...#..","S.*.b.",".b*T..",".*..*.",".b..b.","...#.."]},
  {name:"回廊", rows:["..b.*b","..*..*",".b..T.","S.b#..","....#.",".b.*.b"]},
];
const size = 6;
const cell = 120;
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const mirrorPanel = document.querySelector("#mirrors");
const selector = document.querySelector("#plate");
const next = document.querySelector("#next");
let current = 0;
const sessions = plates.map(plate => ({
  grid:plate.rows.map(row => [...row]), moves:0
}));
plates.forEach(({name},i) => selector.add(new Option((i+1) + " / " + name, i)));

function trace(grid) {
  const y0 = grid.findIndex(row => row.includes("S"));
  let x = grid[y0].indexOf("S"), y = y0, dx = 1, dy = 0;
  const points = [[x+.5,y+.5]], lamps = new Set(), seen = new Set();
  for (;;) {
    const key = [x,y,dx,dy].join();
    if (seen.has(key)) return {points,lamps,end:"loop"};
    seen.add(key);
    x += dx; y += dy;
    if (x<0 || x>=size || y<0 || y>=size) {
      points.push([x+.5-dx/2,y+.5-dy/2]);
      return {points,lamps,end:"edge"};
    }
    points.push([x+.5,y+.5]);
    const tile = grid[y][x];
    if (tile === "*") lamps.add(y*size+x);
    if (tile === "T" || tile === "#" || tile === "S") return {points,lamps,end:tile};
    if (tile === "s") [dx,dy] = [-dy,-dx];
    if (tile === "b") [dx,dy] = [dy,dx];
  }
}

function stroke(points, color, width, close=false) {
  ctx.beginPath();
  points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  if (close) ctx.closePath();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function circle(x,y,r,color,fill=false) {
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
  if (fill) {ctx.fillStyle=color;ctx.fill();}
  else {ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();}
}

function paint() {
  const state = sessions[current], grid = state.grid;
  const {points, lamps, end} = trace(grid);
  const total = grid.flat().filter(tile=>tile==="*").length;
  const solved = end==="T" && lamps.size===total;
  ctx.fillStyle="#10202e";ctx.fillRect(0,0,720,720);ctx.lineCap="round";ctx.lineJoin="round";
  for(let i=0;i<=size;i++){
    stroke([[i*cell,0],[i*cell,720]],"#304351",2);
    stroke([[0,i*cell],[720,i*cell]],"#304351",2);
  }
  const line = points.map(([x,y])=>[x*cell,y*cell]);
  ctx.shadowColor="#ffad49";ctx.shadowBlur=12;
  stroke(line,"#ffbf66",7);
  ctx.shadowBlur=0;
  grid.forEach((row,y)=>row.forEach((tile,x)=>{
    const cx=(x+.5)*cell, cy=(y+.5)*cell;
    if (tile==="s" || tile==="b") {
      const slope=tile==="s"?-1:1;
      const ends=[[cx-36,cy-slope*36],[cx+36,cy+slope*36]];
      stroke(ends,"#172732",16);stroke(ends,"#a9e0ed",8);
      circle(cx,cy,5,"#436275",true);
    } else if (tile==="*") {
      const lit=lamps.has(y*size+x);
      ctx.fillStyle=lit?"#ffd38a":"#293b4a";
      stroke([[cx,cy-17],[cx+17,cy],[cx,cy+17],[cx-17,cy]],lit?"#fff2c6":"#b2c5ca",4,true);ctx.fill();
    } else if (tile==="S") {
      circle(cx,cy,17,"#ffab52",true);
      stroke([[cx-5,cy-7],[cx+4,cy],[cx-5,cy+7]],"#453321",4);
    } else if (tile==="T") {
      circle(cx,cy,25,solved?"#bef5b1":"#8bd7c6");
      circle(cx,cy,13,solved?"#bef5b1":"#8bd7c6",solved);
    } else if (tile==="#") {
      ctx.fillStyle="#425465";ctx.fillRect(cx-30,cy-30,60,60);
      for(let i=-16;i<25;i+=12) stroke([[cx+i-6,cy+20],[cx+i+6,cy-20]],"#9aa7af",3);
    }
  }));
  mirrorPanel.querySelectorAll("button").forEach(button=>{
    const {x,y}=button.dataset;
    button.setAttribute("aria-label","第 "+(+y+1)+" 行第 "+(+x+1)+" 列镜片，当前"+(grid[y][x]==="s"?"右升":"右降"));
  });
  document.querySelector("#meter").textContent = "亮芯 "+lamps.size+" / "+total+"　·　调镜 "+state.moves+" 次";
  const messages={edge:"光束从盘边逸出。","#":"光束被遮光板挡住。",S:"光束折回了光源。",loop:"光束正在盘中循环。",T:"光已入环，还有灯芯未亮。"};
  document.querySelector("#message").textContent=solved ? (current===plates.length-1?"回廊点亮，终盘已接通。":"灯芯全亮，光已入环。") : messages[end];
  next.hidden = !solved || current === plates.length-1;
}

function openPlate(i) {
  current=i;selector.value=String(i);mirrorPanel.replaceChildren();
  sessions[i].grid.forEach((row,y)=>row.forEach((tile,x)=>{
    if (tile!=="s" && tile!=="b") return;
    const button=document.createElement("button");
    button.type="button";button.dataset.x=x;button.dataset.y=y;
    button.style.gridArea=(y+1)+" / "+(x+1);
    button.onclick=()=>{
      const state=sessions[current];
      state.grid[y][x]=state.grid[y][x]==="s"?"b":"s";
      state.moves++;paint();
    };
    mirrorPanel.append(button);
  }));
  paint();
}
selector.onchange=()=>openPlate(Number(selector.value));
document.querySelector("#reset").onclick=()=>{
  sessions[current]={grid:plates[current].rows.map(row=>[...row]),moves:0};
  openPlate(current);
};
next.onclick=()=>{openPlate(current+1);selector.focus();};
openPlate(0);
