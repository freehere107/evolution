const $ = s=>document.querySelector(s);
const pools = [
  ['初晴',[6,7,8,13,12,11,16,17,18]],
  ['听雨',[1,2,3,8,7,6,5,10,15,16,21,22,23,18,19,14,13,12]],
  ['晚照',[12,7,2,1,0,5,10,11,16,15,20,21,22,17,18,23,24,19,14,13,8,9,4,3]]
];
const canvas=$('canvas'), c=canvas.getContext('2d');
const board=$('#leaves');
const turns = Math.PI*2;
const point=i=>[168+216*(i%5),168+216*Math.floor(i/5)];
const adjacent=(i,j)=>Math.abs(i%5-j%5)+Math.abs(Math.floor(i/5)-Math.floor(j/5))===1;
const trophies=new Map();
let level, leaves, path, tip;

function oval(x,y,w,h,ink,angle=0){
  c.fillStyle=ink;
  c.beginPath();
  c.ellipse(x,y,w,h,angle,0,turns);
  c.fill();
}
function stroke(x,y,a,b,ink,width){
  c.strokeStyle=ink;
  c.lineWidth=width;
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(a,b);
  c.stroke();
}
function pad(i,visited){
  c.save();
  c.translate(...point(i));
  c.rotate(i*2.4);
  oval(0,10,94,92,'#021d2e55');
  const g=c.createLinearGradient(-80,-60,70,80);
  g.addColorStop(0,visited?'#488f73':'#c2de7d');
  g.addColorStop(1,visited?'#246657':'#549c61');
  c.fillStyle=g;
  c.beginPath();
  c.arc(0,0,87,.24,turns-.18);
  c.lineTo(-8,0);
  c.fill();
  for(let j=1;j<=12;j++){
    const a=j*turns/13;
    stroke(-8,0,78*Math.cos(a),78*Math.sin(a),'#fffcc53b',2);
  }
  oval(44,37,9,8,'#ffffff99');
  oval(55,22,4,4,'#ffffffe0');
  c.restore();
}

function flower(i){
  c.save();
  c.translate(...point(i));
  c.rotate(i);
  for(const [r,ink] of [[39,'#f28e8c'],[28,'#ffbba6'],[16,'#fff1d2']]){
    c.rotate(.4);
    for(let j=0;j<8;j++){
      c.rotate(turns/8);
      oval(0,r,r*.42,r*.75,ink);
    }
  }
  oval(0,0,16,16,'#f7ad32');
  c.restore();
}

function koi(i,from){
  c.save();
  const [x,y]=point(i), [a,b]=point(from);
  c.translate(x,y);
  c.rotate(Math.atan2(y-b,x-a));
  c.shadowColor='#06292077';
  c.shadowBlur=13;
  c.shadowOffsetY=10;
  for(const s of [-1,1]){
    oval(-82,s*18,39,13,'#fff2cb',-s*.55);
    oval(0,s*38,30,14,'#f9d5a6',-s*.76);
  }
  c.shadowColor='transparent';
  c.fillStyle='#fff6dc';
  c.fill(new Path2D('M-86 0 Q65 -80 83 0 Q65 80 -86 0'));
  oval(47,0,24,29,'#e44517');
  oval(-8,-11,22,20,'#f7672e');
  oval(-26,8,15,10,'#dd351b');
  oval(52,29,7,7,'#2b201b');
  oval(52,-29,7,7,'#2b201b');
  c.restore();
}

function paint(route){
  const water=c.createLinearGradient(0,0,800,1200);
  water.addColorStop(0,['#458d81','#467e96','#b47c61'][level]);
  water.addColorStop(1,'#07383e');
  c.fillStyle=water;
  c.fillRect(0,0,1200,1200);
  let seed=135;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let n=0;n<500;n++) oval(rand()*1200,rand()*1200,rand()*42,rand()*3,'#ddfbeb25');
  for(let n=0;n<55;n++) oval(rand()*1200,rand()*1200,rand()*12,4,'#ffde9c99',rand()*3);
  for(const i of leaves) pad(i,route.includes(i));
  const fish=route.at(-1);
  for(let n=1;n<route.length;n++) stroke(...point(route[n-1]),...point(route[n]),'#ffe6ac',9);
  for(const i of route) flower(i);
  for(const i of leaves){
    if(route.includes(i)||!adjacent(i,fish)) continue;
    c.strokeStyle=i===tip?'#ffab50':'#fffab3';
    c.lineWidth=i===tip?16:4;
    c.beginPath();
    c.arc(...point(i),94,0,turns);
    c.stroke();
    oval(...point(i),11,11,'#fffab3');
  }
  if(route.length!==leaves.length) koi(fish,route.at(-2)??fish-1);
}

// A search is only needed on request. Try the most constrained exit first.
function choices(route){
  return leaves.filter(i=>!route.includes(i)&&adjacent(route.at(-1),i));
}
function solve(route){
  if(route.length===leaves.length) return route;
  const options=choices(route).sort((a,b)=>choices([...route,a]).length-choices([...route,b]).length);
  for(const i of options){
    const result=solve([...route,i]);
    if(result) return result;
  }
}
function render(note=''){
  const finished=path.length===leaves.length;
  if(finished) trophies.set(level,path.slice());
  paint(path);
  for(const b of board.children){
    const i=+b.dataset.cell;
    const state=i===path.at(-1)&&!finished?'锦鲤':path.includes(i)?'莲花':choices(path).includes(i)?'可游':'莲叶';
    b.setAttribute('aria-label',Math.floor(i/5)+1+' 行 '+(i%5+1)+' 列，'+state+(i===tip?'，提示':''));
  }
  for(const [n,b] of [...$('nav').children].entries()){
    b.textContent=pools[n][0]+(trophies.has(n)?' ✓':'');
    b.setAttribute('aria-current',String(n===level));
  }
  $('strong').textContent='第'+'一二三'[level]+'池 · '+pools[level][0];
  $('#count').textContent=path.length+' / '+leaves.length;
  $('#undo').disabled=$('#reset').disabled=path.length===1;
  $('#hint').hidden=finished;
  $('#next').hidden=!finished||trophies.size===3;
  $('#save').hidden=trophies.size!==3;
  $('[role=status]').textContent=finished?(trophies.size===3?'三池花满，收下你的游莲纪念画吧。':'满池花开！试试另一池。'):
    note||(!choices(path).length?'游到尽头了，退一步或点提示找出路。':'沿亮圈游动，也可用方向键。');
}

function move(i){
  if(path.length===leaves.length) return;
  if(!choices(path).includes(i)) return render('请选择紧邻锦鲤、尚未开花的亮圈。');
  path.push(i);
  tip=null;
  render();
}
function openPool(n){
  level=n;
  leaves=pools[n][1];
  path=[leaves[0]];
  tip=null;
  board.replaceChildren();
  for(const i of [...leaves].sort((a,b)=>a-b)){
    const b=document.createElement('button');
    b.dataset.cell=i;
    b.style.gridArea=(Math.floor(i/5)+1)+' / '+(i%5+1);
    b.onclick=()=>move(i);
    board.append(b);
  }
  render();
}
pools.forEach(([name],i)=>{
  const b=document.createElement('button');
  b.onclick=()=>openPool(i);
  $('nav').append(b);
});
document.onkeydown=e=>{
  const delta={ArrowUp:-5,ArrowDown:5,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(delta&&!e.metaKey&&!e.altKey&&!e.ctrlKey){
    e.preventDefault();
    move(path.at(-1)+delta);
  }
};
$('#undo').onclick=()=>{path.pop();tip=null;render()};
$('#reset').onclick=()=>openPool(level);
$('#next').onclick=()=>openPool(pools.findIndex((_,i)=>!trophies.has(i)));
$('#hint').onclick=()=>{
  // Keep as much of the player's route as possible, with no automatic undo.
  for(let n=path.length;n>0;n--){
    const route=solve(path.slice(0,n));
    if(!route) continue;
    tip=n===path.length?route[n]:null;
    return render(tip===null?'请退 '+(path.length-n)+' 步，再点提示。':'游向橙圈，第 '+(Math.floor(tip/5)+1)+' 行第 '+(tip%5+1)+' 列。');
  }
};
$('#save').onclick=()=>{
  const print=document.createElement('canvas');
  print.width=1800;
  print.height=900;
  const ink=print.getContext('2d');
  ink.fillStyle='#f5f1e4';
  ink.fillRect(0,0,1800,900);
  ink.fillStyle='#183f38';
  ink.textAlign='center';
  ink.font='bold 74px serif';
  ink.fillText('游 莲',900,111);
  ink.font='38px serif';
  const current=level;
  for(let n=0;n<3;n++){
    level=n;
    leaves=pools[n][1];
    paint(trophies.get(n));
    ink.drawImage(canvas,60+570*n,175,540,540);
    ink.fillText(pools[n][0]+'  ·  '+leaves.length+' 朵',330+570*n,805);
  }
  level=current;
  leaves=pools[level][1];
  paint(path);
  const a=document.createElement('a');
  a.download='游莲-三池花满.png';
  a.href=print.toDataURL();
  a.click();
};
openPool(0);
