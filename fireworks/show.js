const $ = selector => document.querySelector(selector);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const backdrop = document.createElement('canvas');
const colors = ['#ff9960','#ff688f','#ffda64','#53e7bb','#67bfff','#c198ff'];
const names = ['柿橙','桃红','金黄','青绿','湖蓝','藤紫'];
const symbols = ['✳','◎','☂'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const max = 12, interval = 780, duration = 2450;
let rest, W, H, size, color = 0, form = 0, frame, start, active = -1;
let cursor = null, flashes = [], show = [];
const tau = Math.PI * 2;

function dot(c,x,y,r,ink) {
  c.fillStyle = ink;
  c.beginPath();
  c.arc(x,y,r,0,tau);
  c.fill();
}

function landscape() {
  const c = backdrop.getContext('2d');
  W = backdrop.width = canvas.width = Math.round(canvas.clientWidth * 2);
  H = backdrop.height = canvas.height = Math.round(canvas.clientHeight * 2);
  size = Math.min(W,H);
  let seed = 42;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sky = c.createLinearGradient(0,0,0,H);
  ['#060e29','#142457','#494380','#e58388','#19264b','#080f27'].forEach(
    (ink,i) => sky.addColorStop([0,.4,.65,.8,.81,1][i],ink));
  c.fillStyle = sky;
  c.fillRect(0,0,W,H);
  for(let i=0;i<250;i++) dot(c,rand()*W,rand()*.72*H,rand()*2,'#fff9');
  c.shadowBlur = 40;
  c.shadowColor = '#ffdca4';
  dot(c,.88*W,.19*H,.034*size,'#fff1ce');
  c.shadowBlur = 0;
  const bank = .81 * H;
  for(let l=0;l<2;l++){
    const ink = l ? '#0b1532' : '#363566';
    for(let x=0;x<W;){
      const width = 18+rand()*50;
      const h = (.02 + rand()**2 * (.12-l*.045)) * H;
      c.fillStyle = ink;
      c.fillRect(x,bank-h,width,h+1);
      for(let y=bank-h+7;y<bank-4;y+=10){
        for(let u=x+4;u<x+width-4;u+=9){
          c.fillStyle = rand()<.5 ? '#fbb57e' : '#a099cc';
          if(rand()<.26) c.fillRect(u,y,4,3);
        }
      }
      x+=width+1;
    }
  }
  // Suspension bridge with a string of lights.
  c.fillStyle = '#080e21';
  c.fillRect(0,.76*H,W,10);
  for(let x=0;x<W;x+=8){
    const t = (x/W+.25)% .5 - .25;
    const y = (.737 - 1.95*t*t)*H;
    c.fillRect(x,y,9,3);
    if(x%24===0) c.fillRect(x,y,2,.76*H-y);
    if(x%16===0) dot(c,x,y,2,'#ffce8e');
  }
  for(const x of [.25*W,.75*W]){
    c.fillStyle = '#080e21';
    c.fillRect(x-6,.6*H,12,.212*H);
    dot(c,x,.6*H,4,'#ff685c');
  }
  // Broken reflections.
  for(let y=Math.ceil(bank);y<H;y+=2){
    c.globalAlpha = .66*(H-y)/(H-bank);
    c.drawImage(backdrop,0,2*bank-y-2,W,2,(rand()-.5)*28,y,W,2);
  }
  c.globalAlpha = 1;
  for(let i=0;i<500;i++) c.fillRect(rand()*W,bank+rand()*.19*H,rand()*38,1);
  draw(performance.now());
}

function burst([x,y,f,k],ms){
  const X = W*x/100, Y = H*y/100, ink = colors[k];
  const t = reduced.matches ? .36 : (ms-430)/(duration-430);
  if(t<0){
    const h = Y+(H*.8-Y)*t*t*22;
    dot(ctx,X,h,4,'#fff6db');
    for(let j=1;j<12;j++) dot(ctx,X,h+j*4,2-j*.14,ink);
    return;
  }
  const radius = size*[.205,.154,.19][f];
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = Math.min(1,(1-t)*1.65);
  const glow = ctx.createRadialGradient(X,Y,0,X,Y,radius);
  glow.addColorStop(0,ink+'40');
  glow.addColorStop(1,ink+'00');
  dot(ctx,X,Y,radius,glow);
  const count = [132,64,86][f];
  for(let i=0;i<count;i++){
    const a = tau*i/count, speed = f===1 ? 1 : .58+.42*Math.sin(i*43)**2;
    const v = radius * speed;
    for(let j=15;j>=0;j--){
      const u = t-j*(f===2 ? .016 : .01);
      if(u<0) continue;
      const r = v*(1-Math.exp(-5*u));
      const px = X+Math.cos(a)*r;
      const py = Y+Math.sin(a)*r+(f===2 ? 1.8 : .48)*radius*u*u;
      dot(ctx,px,py,(1-j/16)*size*.003,j===0?'#fff8db':ink);
    }
  }
  ctx.fillStyle = ink+'55';
  for(let j=0;j<32;j++){
    ctx.fillRect(X+radius*.43*Math.sin(j*27)-radius*.17,H*(.82+.005*j),radius*.34,2);
  }
  ctx.restore();
}

function draw(now){
  cancelAnimationFrame(frame);
  ctx.drawImage(backdrop,0,0);
  if(start!==undefined){
    const elapsed = Math.max(0,now-start);
    active = Math.min(show.length-1,Math.floor(elapsed/interval));
    if(elapsed >= interval*(show.length-1)+duration) return stop(true);
    flashes = show.map((cue,i)=>({cue,at:start+i*interval}));
    const list=$('ol').childNodes;
    if(!list[active].classList.contains('active')){
      list.forEach((li,i)=>li.classList.toggle('active',i===active));
    }
  }
  flashes = flashes.filter(item=>now-item.at<duration);
  for(const {cue,at} of flashes) if(now>=at) burst(cue,now-at);
  if(!show.length){
    burst([34,32,0,0],1140);
    burst([62,42,2,4],1110);
    burst([54,18,1,1],850);
  }
  if(cursor && start===undefined){
    ctx.strokeStyle='#fff';
    ctx.lineWidth=3;
    ctx.beginPath();
    ctx.arc(W*cursor[0]/100,H*cursor[1]/100,16,0,tau);
    ctx.stroke();
  }
  clearTimeout(rest);
  if(flashes.length || start!==undefined){
    if(reduced.matches){
      const times = flashes.map(({at})=>at>now ? at : at+duration);
      rest=setTimeout(()=>draw(performance.now()),Math.max(1,Math.min(...times)-now));
    }else frame = requestAnimationFrame(draw);
  }
}
const axes = (x,y) => [Math.max(6,Math.min(94,Math.round(x))),Math.max(7,Math.min(62,Math.round(y)))];
const message = text => $('[role=status]').textContent=text;
function refresh(note){
  const playing = start!==undefined;
  $('#meter').textContent = show.length+' / '+max;
  $('#hint').textContent = show.length ? '' : '点按天空，放第一朵烟花';
  $('#play').textContent = playing ? '■ 停止' : '▶ 播放';
  $('#play').disabled = !show.length;
  for(const b of document.querySelectorAll('#undo,#clear,#share')) b.disabled = playing || !show.length;
  for(const b of document.querySelectorAll('#forms button,#colors button')) b.disabled = playing;
  $('ol').replaceChildren(...Array.from({length:max},(_,i)=>{
    const li = document.createElement('li');
    if(show[i]){
      const [,,f,k] = show[i];
      li.textContent = symbols[f];
      li.style.color = colors[k];
      li.title = names[k]+$('#forms').children[f].textContent;
    }
    return li;
  }));
  $('input').hidden = true;
  message(note || (show.length===max ? '已排满，播放整场或撤销最后一朵。' : '选花型和颜色，点按天空安排落点。最多 12 朵。'));
  draw(performance.now());
}

function stop(done){
  start=undefined;
  flashes=[];
  refresh(done?'演出结束。可以重播，也可以分享给朋友。':'已停止播放。');
}
function play(){
  start=performance.now();
  refresh('放映中…');
}
function add(pos){
  if(start!==undefined || show.length>=max) return;
  const cue = [...pos,form,color];
  show.push(cue);
  flashes.push({cue,at:performance.now()});
  history.replaceState(null,'',location.pathname);
  refresh();
}
canvas.onclick=e=>{
  cursor=null;
  add(axes(e.offsetX*100/canvas.clientWidth,e.offsetY*100/canvas.clientHeight));
};
canvas.onkeydown=e=>{
  if(start!==undefined) return;
  const dirs={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowDown:[0,4],ArrowUp:[0,-4]};
  if(e.key==='Enter'||e.key===' '){
    e.preventDefault();
    add(cursor || [50,32]);
  }else if(dirs[e.key]){
    e.preventDefault();
    const [x,y]=cursor || [50,32], [dx,dy]=dirs[e.key];
    cursor=axes(x+dx,y+dy);
    draw(performance.now());
  }
};
canvas.onblur=()=>{ cursor=null; draw(performance.now()); };
colors.forEach((ink,i)=>{
  const b=document.createElement('button');
  b.style.setProperty('--ink',ink);
  b.setAttribute('aria-label',names[i]);
  b.title=names[i];
  b.setAttribute('aria-pressed',String(!i));
  $('#colors').append(b);
});
for(const group of [$('#forms'),$('#colors')]){
  const buttons = Array.from(group.children);
  buttons.forEach((b,i)=>b.onclick=()=>{
    if(group.id==='forms') form=i;
    else color=i;
    buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
  });
}
function remove(count){
  show.length-=count;
  flashes=[];
  history.replaceState(null,'',location.pathname);
  refresh();
}
$('#undo').onclick=()=>remove(1);
$('#clear').onclick=()=>remove(show.length);
$('#play').onclick=()=>start===undefined ? play() : stop(false);
$('#share').onclick=async()=>{
  const link=new URL(location.href);
  link.hash='sky1/'+show.map(([x,y,f,k])=>[x,y,f,k].join(',')).join('/');
  history.replaceState(null,'',link);
  try{
    await navigator.clipboard.writeText(link.href);
    message('演出链接已复制。打开链接即可观看。');
  }catch{
    $('input').value=link.href;
    $('input').hidden=false;
    $('input').select();
    message('复制下方链接，分享这场演出。');
  }
};
function load(){
  show=[];
  flashes=[];
  start=undefined;
  const hash=location.hash;
  if(!hash) return refresh();
  if(/^#sky1(\/\d{1,2},\d{1,2},[0-2],[0-5]){1,12}$/.test(hash)){
    const cues=hash.split('/').slice(1).map(s=>s.split(',').map(Number));
    if(cues.every(([x,y])=>x>=6&&x<=94&&y>=7&&y<=62)){
      show=cues;
      return play();
    }
  }
  refresh('演出链接不完整，可以重新编排。');
}
new ResizeObserver(landscape).observe(canvas);
window.onhashchange=load;
landscape();
load();
