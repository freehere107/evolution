function polygon(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fill();
}

function mountain(ctx, x, y, width, height) {
  polygon(ctx, [[x,y],[x+width*.49,y-height],[x+width,y]], "#456665");
  polygon(ctx, [[x+width*.49,y-height],[x+width*.68,y-height*.64],[x+width*.55,y-height*.71],[x+width*.50,y-height*.65],[x+width*.45,y-height*.78],[x+width*.33,y-height*.68]], "#f6eacb");
}

function pine(ctx, x, y, h, fill) {
  polygon(ctx, [[x,y-h],[x+h*.24,y-h*.49],[x+h*.13,y-h*.49],[x+h*.37,y],[x-h*.37,y],[x-h*.13,y-h*.49],[x-h*.24,y-h*.49]], fill);
}

// 240 × 120 print shared by the destination postmark and the downloadable tag.
function landscape(ctx, trip) {
  ctx.fillStyle = ["#e9c699", "#d7d3ad", "#d7d5c2"][trip];
  ctx.fillRect(0, 0, 240, 120);
  ctx.fillStyle = "#d16b44";
  ctx.beginPath(); ctx.arc(trip === 2 ? 55 : 175, 34, 16, 0, 2*Math.PI); ctx.fill();
  if (trip === 0) {
    polygon(ctx, [[0,84],[47,75],[86,81],[133,59],[158,62],[201,83],[240,72],[240,120],[0,120]], "#708b80");
    ctx.fillStyle = "#547d7a"; ctx.fillRect(0,86,240,34);
    ctx.fillStyle = "#dae0c6";
    for(let i=0;i<16;i++) ctx.fillRect((i*61+7)%217, 89+(i*11)%28, 11+i%22, 1.3);
    polygon(ctx, [[-3,116],[33,83],[78,81],[123,110],[153,120],[0,120]], "#315c54");
    polygon(ctx, [[51,83],[56,46],[65,46],[71,83]], "#f7e4ba");
    polygon(ctx, [[54,62],[67,62],[68,68],[53,68]], "#ae523a");
    ctx.fillStyle = "#354d48"; ctx.fillRect(54,39,13,9); ctx.fillRect(52,47,17,2);
    ctx.fillStyle = "#e7b56b"; ctx.fillRect(57,41,7,5);
    polygon(ctx, [[51,39],[60,32],[70,39]], "#943e30");
  } else if (trip === 1) {
    mountain(ctx,-40,102,196,62); mountain(ctx,51,104,207,57);
    for(let i=0;i<11;i++) pine(ctx,(i*31)%245,95+(i*7)%20,29+(i*13)%36,i%2 ? "#557b62" : "#6d8e70");
    polygon(ctx, [[0,98],[60,84],[119,98],[182,86],[240,91],[240,120],[0,120]], "#335b4d");
    pine(ctx,23,116,73,"#264c44"); pine(ctx,206,116,53,"#294f45");
    polygon(ctx, [[88,120],[113,106],[147,100],[153,95],[164,94],[156,100],[126,106],[111,120]], "#cba979");
  } else {
    mountain(ctx,-51,113,169,74); mountain(ctx,40,112,163,102); mountain(ctx,132,113,151,79);
    polygon(ctx, [[0,104],[79,85],[135,98],[187,76],[240,91],[240,120],[0,120]], "#789089");
    polygon(ctx, [[0,115],[83,94],[141,107],[191,90],[240,100],[240,120],[0,120]], "#3c625d");
    for(let i=0;i<6;i++) pine(ctx,8+i*12,118,17+i%3*5,"#31554c");
  }
  let grain = 137;
  for(let i=0;i<500;i++){
    grain=grain*16807%2147483647; const x=grain%240;
    grain=grain*16807%2147483647; const y=grain%120;
    ctx.fillStyle = i%2 ? "rgba(255,250,218,.22)" : "rgba(49,53,40,.10)";
    ctx.fillRect(x,y,1.1,.75);
  }
}

export function drawPostcard(canvas, trip) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save(); ctx.scale(canvas.width/240,canvas.height/120);
  landscape(ctx,trip); ctx.restore();
}

export function drawTag(canvas, route, index, note = "") {
  const ctx = canvas.getContext("2d");
  const dark="#36483d", red="#9b4935", paper="#f3e8c8";
  ctx.fillStyle=paper; ctx.fillRect(0,0,1120,420);
  ctx.strokeStyle=dark;ctx.lineWidth=4;ctx.strokeRect(15,15,1090,390);
  ctx.save();ctx.translate(37,39);ctx.scale(1.73,2.85);landscape(ctx,index);ctx.restore();
  ctx.strokeStyle="#85785d";ctx.lineWidth=2;ctx.setLineDash([8,8]);
  ctx.beginPath();ctx.moveTo(477,24);ctx.lineTo(477,396);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=red;ctx.font="bold 25px monospace";ctx.fillText("BAGGAGE  /  "+route.code,508,76);
  ctx.fillStyle=dark;ctx.font='bold 85px "Songti SC",serif';ctx.fillText(route.name+"站",504,188,483);
  if (note) {
    ctx.font='22px "PingFang SC",sans-serif';
    const text=Array.from(note);
    ctx.fillText(text.slice(0,18).join(""),508,221,475);
    ctx.fillText(text.slice(18).join(""),508,250,475);
  } else {
    ctx.font='30px "PingFang SC",sans-serif';ctx.fillText(route.subtitle,508,243,475);
  }
  ctx.fillRect(508,269,378,2);
  ctx.font="25px monospace";ctx.fillText(route.width+" × "+route.height+"   /   "+route.pieces.length+" 件已装",508,312);
  ctx.font='21px "PingFang SC", sans-serif';ctx.fillText("合箱　·　旅行收纳拼图",508,362);
  // The punched ticket eyelet stays clear of all type.
  ctx.fillStyle="#b89e63";ctx.beginPath();ctx.arc(1036,206,28,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#534f40";ctx.beginPath();ctx.arc(1036,206,16,0,Math.PI*2);ctx.fill();
}

export function drawFabric(ctx, cells, size, piece, anchorMark = false) {
  const locations = new Set(cells.map(([x, y]) => x+","+y));
  ctx.save(); ctx.scale(size,size);
  ctx.beginPath(); cells.forEach(([x,y]) => ctx.rect(x,y,1,1));
  ctx.fillStyle=piece.color;ctx.fill();ctx.save();ctx.clip();
  ctx.fillStyle="rgba(55,54,42,.13)";ctx.strokeStyle="rgba(55,54,42,.15)";ctx.lineWidth=.035;
  for(const [x,y] of cells){
    if(piece.id%3===0){
      for(let n=-4;n<5;n++) {ctx.beginPath();ctx.moveTo(x+n*.29,y);ctx.lineTo(x+n*.29+1,y+1);ctx.stroke();}
    } else if(piece.id%3===1){
      for(let i=0;i<4;i++) for(let j=0;j<4;j++){
        ctx.beginPath();ctx.arc(x+(i+.5)/4,y+(j+.5)/4,.023,0,Math.PI*2);ctx.fill();
      }
    } else {
      for(let n=0;n<4;n++){ctx.fillRect(x+n*.25,y,.045,1);ctx.fillRect(x,y+n*.25,1,.037);}
    }
  }
  ctx.restore();
  ctx.lineCap="round"; ctx.lineJoin="round";
  const edges = [[0,-1,0,0,1,0],[1,0,1,0,1,1],[0,1,1,1,0,1],[-1,0,0,1,0,0]];
  for(const [x,y] of cells) for(const [dx,dy,x1,y1,x2,y2] of edges){
    if(locations.has((x+dx)+","+(y+dy))) continue;
    ctx.beginPath();ctx.moveTo(x+x1,y+y1);ctx.lineTo(x+x2,y+y2);
    ctx.lineWidth=.05;ctx.strokeStyle="#574f3e";ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+x1-dx*.075+(x2-x1)*.07,y+y1-dy*.075+(y2-y1)*.07);
    ctx.lineTo(x+x2-dx*.075-(x2-x1)*.07,y+y2-dy*.075-(y2-y1)*.07);
    ctx.lineWidth=.018;ctx.strokeStyle="rgba(255,250,223,.85)";ctx.setLineDash([.07,.05]);ctx.stroke();ctx.setLineDash([]);
  }
  const [ax,ay]=cells[0];
  ctx.fillStyle="#fffae7";ctx.strokeStyle="#584e3a";ctx.lineWidth=.025;
  ctx.beginPath();ctx.arc(ax+.5,ay+.5,anchorMark?.14:.10,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.restore();
}
