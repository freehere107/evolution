export const palettes = [
  ['#e0cfaa','#fff1cf','#d65a35','#799c90','#386e68','#133f40'],
  ['#df825d','#ffdf9a','#fff1be','#bc6960','#784458','#3a3044'],
  ['#162b4b','#8baac0','#fdf0cb','#49668a','#253f63','#0d233a']
];
export const left = 34, right = 866;
export const bounds = [[108,287],[245,395],[361,524]];

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function original() {
  const peaks = [
    [215,158,182,124,202,178,234,214,189,228,167,208],
    [272,294,258,322,305,350,323,277,292,253,289,276],
    [388,411,443,412,433,463,481,462,421,396,406,367]
  ];
  const rows = peaks.map(points => Array.from({length:right-left+1},(_,i)=>{
    const pos = i / (right-left) * (points.length-1);
    const n = Math.floor(pos);
    return points[n] + ((points[n+1] ?? points[n])-points[n]) * (pos-n);
  }));
  return {rows,sun:[616,124],palette:0};
}

const paper = document.createElement('canvas');
paper.width = 1800;
paper.height = 1350;
const grain = paper.getContext('2d');
const texture = grain.createImageData(1800,1350);
const random = randomSource(234);
for(let i=0; i<texture.data.length; i+=4) {
  const value = random() > .5 ? 255 : 0;
  texture.data[i] = texture.data[i+1] = texture.data[i+2] = value;
  texture.data[i+3] = random()*37;
}
grain.putImageData(texture,0,0);

function pine(ctx,x,y,h) {
  ctx.fillRect(x-h*.018,y-h,h*.036,h+3);
  for(let tier=0;tier<5;tier++) {
    const top = y-h+tier*h*.135;
    const span = h*(.065+tier*.028);
    ctx.beginPath();
    ctx.moveTo(x,top);
    ctx.lineTo(x+span,top+h*.28);
    ctx.lineTo(x,top+h*.24);
    ctx.lineTo(x-span,top+h*.28);
    ctx.fill();
  }
}

function mountain(ctx,row,layer,color) {
  const rand = randomSource(128+layer);
  const profile = row.map((y,i)=>y+Math.sin(i*.09)*3+Math.sin(i*.31)*1.6+rand()*3);
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(left,560);
  profile.forEach((y,i)=>ctx.lineTo(left+i,y));
  ctx.lineTo(right,560);
  ctx.closePath();
  ctx.fill();
  if(layer) {
    for(let i=0; i<profile.length; i+=2+Math.floor(rand()*6)) {
      const height = (layer===1 ? 17 : 49) * (.18+rand()*.82) * (.72+.37*Math.cos(i*.041));
      pine(ctx,left+i,profile[i],height);
    }
  }
}

export function render(ctx,state,title,artist,colors = palettes[state.palette],decorate) {
  ctx.setTransform(2,0,0,2,0,0);
  ctx.fillStyle='#fbf5e5';
  ctx.fillRect(0,0,900,675);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left,34,right-left,526);
  ctx.clip();
  const sky=ctx.createLinearGradient(0,34,0,345);
  sky.addColorStop(0,colors[0]);
  sky.addColorStop(1,colors[1]);
  ctx.fillStyle=sky;
  ctx.fillRect(left,34,right-left,526);
  ctx.fillStyle=colors[2];
  ctx.beginPath();
  ctx.arc(...state.sun,48,0,Math.PI*2);
  ctx.fill();
  const rand=randomSource(33);
  ctx.fillStyle='#fff8df3a';
  for(let i=0;i<30;i++) {
    const x=rand()*900,y=55+rand()*167;
    ctx.beginPath();
    ctx.ellipse(x,y,15+rand()*112,.6+rand()*2,0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.strokeStyle=state.palette===2?'#f1ddbb':'#394b44';
  ctx.lineWidth=1.8;
  for(const [x,y,w] of [[327,98,12],[360,109,8],[377,85,9],[401,95,6],[351,77,7]]) {
    ctx.beginPath();
    ctx.moveTo(x-w,y-4);
    ctx.quadraticCurveTo(x-2,y-4,x,y+2);
    ctx.quadraticCurveTo(x+3,y-4,x+w,y-5);
    ctx.stroke();
  }
  state.rows.forEach((row,i)=>mountain(ctx,row,i,colors[i+3]));
  if (decorate) decorate(ctx);
  ctx.restore();
  ctx.fillStyle='#203d37';
  ctx.font='600 34px "Songti SC",serif';
  ctx.fillText(title || '山外有山',left,631,510);
  ctx.textAlign='right';
  ctx.font='21px "Songti SC",serif';
  ctx.fillText(artist || '无名氏',808,626,230);
  ctx.textAlign='left';
  ctx.fillStyle='#af4028';
  ctx.fillRect(825,595,40,40);
  ctx.font='bold 25px serif';
  ctx.fillStyle='#fff2d3';
  ctx.fillText('山',832,624);
  ctx.drawImage(paper,0,0,900,675);
}
