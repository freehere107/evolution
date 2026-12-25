const $=s=>document.querySelector(s);
const buildings=[
  ['松针巷','#bd5140','#723643',[0,10,13]],
  ['月牙街','#257a7a','#1b4855',[2,5,7,9,12]],
  ['星子里','#906196','#522f59',[5,9,10,11,12,14,15]]
];
const canvas=$('canvas'), pen=canvas.getContext('2d');
const full=65535, best=[], windows=[], moves=[];
let level, lights, tip;

function toggle(bits,i){
  return bits^(1<<i)^(i%4?1<<(i-1):0)^(i%4<3?1<<(i+1):0)^(i>=4?1<<(i-4):0)^(i<12?1<<(i+4):0);
}
// After choosing the top row, each dark window forces a press directly below it.
function solution(bits){
  let shortest;
  for(let top=0;top<16;top++){
    const path=[];
    let state=bits;
    for(let i=0;i<16;i++){
      if(i<4?top&(1<<i):!(state&(1<<(i-4)))){
        path.push(i);
        state=toggle(state,i);
      }
    }
    if(state===full&&(!shortest||path.length<shortest.length))shortest=path;
  }
  return shortest;
}

function paint(c,n,state){
  const [,wall,trim]=buildings[n];
  const box=(ink,x,y,w,h)=>{c.fillStyle=ink;c.fillRect(x,y,w,h)};
  const dot=(ink,x,y,r)=>{
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  };
  const shape=(ink,d)=>{c.fillStyle=ink;c.fill(new Path2D(d))};
  const sky=c.createLinearGradient(0,0,0,600);
  sky.addColorStop(0,'#092039');sky.addColorStop(.78,'#5485ac');sky.addColorStop(1,'#ffc798');
  box(sky,0,0,600,600);
  dot('#ffdf92',490,78,34);
  for(let i=0;i<190;i++)dot('#fff9',(i*727)%601,(i*i*19)%563,1+i%3);
  for(let x=0;x<600;x+=48){
    const y=300+Math.sin(x)*72;
    box('#244059',x,y,48,260);
    for(let j=0;j<6;j++)box('#ffe193',x+8+(j%2)*22,y+14+j*28,9,14);
  }
  box('#95bbd7',0,523,600,77);
  box(trim,386,42,43,68);
  box('#f4fbff',380,37,55,13);
  box(wall,88,110,424,443);
  box(trim,88,110,424,14);
  shape(trim,'M69 112L177 41H367L531 112Z');
  shape('#eefcff','M67 106L176 34H371L535 106Q523 124 511 107L368 52H180L91 109Q77 126 67 106');
  for(let i=0;i<14;i++)dot(i%2?'#ffd85b':'#ff946a',105+i*30,101+Math.sin(i/13*Math.PI)*6,5);
  for(let i=0;i<16;i++){
    const x=156+i%4*96,y=165+Math.floor(i/4)*90;
    const lit=state&(1<<i);
    box(trim,x-37,y-35,74,74);
    box('#18253a',x-32,y-31,64,63);
    c.save();
    if(lit){c.shadowColor='#ffc040';c.shadowBlur=26}
    box(lit?'#ffcc60':'#365673',x-28,y-27,56,55);
    c.restore();
    box(lit?'#fff6b0':'#43617e',x-28,y-27,56,25);
    box('#202b40',x-2,y-28,4,58);
    box('#202b40',x-29,y-4,58,4);
    if(i%5===n){
      c.save();c.translate(x+15,y+18);
      shape('#162136','M-10 10Q-8 3 -5 1L-7 -11L0 -6L7 -11L5 1Q10 4 10 10Z');
      c.restore();
    }
    box('#dbf2fb',x-38,y+32,76,7);
    dot('#dbf2fb',x-26,y+39,5);
  }
  box(trim,250,489,100,65);
  box('#13344a',260,499,80,55);
  for(const x of [267,304])box('#ffda80',x,505,29,27);
  shape('#d9eff9','M0 528Q120 584 265 552T600 531V600H0Z');
  for(const x of [69,531]){
    c.save();c.translate(x,541);
    box('#412933',-7,-51,14,60);
    for(let i=0;i<4;i++){
      c.translate(0,-31);c.scale(.83,1);
      shape('#114450','M-71 0L0 -84L71 0Q0 17 -71 0');
      shape('#d9faff','M-60 -12L0 -89L60 -12L14 -25L-7 -12L-33 -19Z');
    }
    c.restore();
  }
}
function draw(note){
  paint(pen,level,lights);
  const done=lights===full;
  if(done)best[level]=Math.min(best[level]??Infinity,moves.length);
  windows.forEach((b,i)=>{
    const on=!!(lights&(1<<i));
    b.setAttribute('aria-pressed',on);
    b.setAttribute('aria-label',loc(i)+(on?'，亮':'，暗')+(tip===i?'，提示':''));
    b.classList.toggle('tip',i===tip);
    b.disabled=done;
  });
  [...$('nav').children].forEach((b,i)=>{
    b.textContent=buildings[i][0]+(best[i]?' ✓':'');
    b.setAttribute('aria-current',i===level);
  });
  const all=buildings.every((_,i)=>best[i]);
  $('strong').textContent=buildings[level][0];
  $('#score').textContent=moves.length+' 步'+(best[level]?' · 最佳 '+best[level]:'');
  $('#undo').disabled=!moves.length||done;
  $('#reset').disabled=!moves.length;
  $('#hint').hidden=done;
  $('#next').hidden=!done||all;
  $('#save').hidden=!all;
  $('[role=status]').textContent=done?(all?'满街灯火，收藏你的冬夜街景吧。':'整栋楼亮了！去下一栋吧。'):
    note||'还有 '+windows.filter((_,i)=>!(lights&(1<<i))).length+' 扇暗窗。';
}
const loc=i=>'第 '+(Math.floor(i/4)+1)+' 行第 '+(i%4+1)+' 列';
function open(n){
  level=n;
  lights=buildings[n][3].reduce(toggle,full);
  moves.length=0;tip=null;draw();
}
buildings.forEach((_,i)=>{
  const b=document.createElement('button');
  b.onclick=()=>open(i);
  $('nav').append(b);
});
for(let i=0;i<16;i++){
  const b=document.createElement('button');
  windows.push(b);
  b.onclick=()=>{
    moves.push(i);lights=toggle(lights,i);tip=null;draw();
  };
  $('#windows').append(b);
}
$('#hint').onclick=()=>{
  const route=solution(lights);
  tip=route[0];
  draw('点青框，'+loc(tip)+'。最少还需 '+route.length+' 步。');
};
$('#undo').onclick=()=>{lights=toggle(lights,moves.pop());tip=null;draw()};
$('#reset').onclick=()=>open(level);
$('#next').onclick=()=>open(buildings.findIndex((_,i)=>!best[i]));
$('#save').onclick=()=>{
  const page=document.createElement('canvas');
  page.width=1800;page.height=1000;
  const c=page.getContext('2d');
  c.fillStyle='#101f35';c.fillRect(0,0,1800,1000);
  c.fillStyle='#ffe8b0';c.textAlign='center';c.font='bold 76px serif';
  c.fillText('亮 灯 夜',900,130);
  buildings.forEach(([name],i)=>{
    c.save();c.translate(i*600,206);c.beginPath();c.rect(0,0,600,600);c.clip();paint(c,i,full);c.restore();
    c.font='40px serif';c.fillText(name+'  ·  最佳 '+best[i]+' 步',300+600*i,918);
  });
  const a=document.createElement('a');
  a.download='亮灯夜-满街灯火.png';a.href=page.toDataURL();a.click();
};
pen.scale(2,2);
open(0);
