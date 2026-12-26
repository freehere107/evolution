const $=s=>document.querySelector(s);
const canvas=$('canvas'), c=canvas.getContext('2d');
const page=document.createElement('canvas');
page.width=page.height=1800;
const ink=page.getContext('2d');
const gears=[36,40,42], colors=['#65ece4','#ffc871','#fb8398','#a699ff','#fff4da'];
const names=['湖绿','琥珀','珊瑚','紫藤','月白'];
const tau=2*Math.PI, R=384, limit=24;
const gcd=(a,b)=>b?gcd(b,a%b):a;
const reach=$('#reach'), draw=$('#draw');
let gear=0, color=0, frame=null;
const layers=[{r:168,d:153,tint:colors[1]}];
ink.setTransform(2,0,0,2,900,900);

function circle(ctx,x,y,r,stroke,width=1){
  ctx.strokeStyle=stroke;
  ctx.lineWidth=width;
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.stroke();
}
function ticks(ctx,x,y,r,count,angle,length){
  ctx.save();
  ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();
  for(let i=0;i<count;i++){
    ctx.moveTo(r,0);ctx.lineTo(r+(i%4?length:length*1.6),0);
    ctx.rotate(tau/count);
  }
  ctx.strokeStyle='#b6d0de9f';ctx.lineWidth=1.6;ctx.stroke();
  ctx.restore();
}
function settings(){
  const r=gears[gear]*4;
  return {r,d:r*reach.value/100,tint:colors[color]};
}
// The center completes r/gcd(R,r) revolutions before the pen returns.
function trace(ctx,{r,d,tint},progress,preview=false){
  const a=R-r, end=tau*r/gcd(R,r)*progress;
  const n=Math.max(1,Math.ceil(end*100));
  let x,y,u,v,t;
  ctx.save();
  ctx.strokeStyle=tint;
  ctx.lineWidth=preview?1.6:2.3;
  if(preview){ctx.globalAlpha=.66;ctx.setLineDash([6,6])}
  ctx.beginPath();
  for(let i=0;i<=n;i++){
    t=i*end/n;
    u=a*Math.sin(t);v=-a*Math.cos(t);
    x=u-d*Math.sin(t*a/r);y=v-d*Math.cos(t*a/r);
    ctx.lineTo(x,y);
  }
  ctx.stroke();ctx.restore();
  return {x,y,u,v,angle:-t*a/r};
}
function print(){
  const g=ink.createRadialGradient(0,0,10,0,0,590);
  g.addColorStop(0,'#163958');g.addColorStop(1,'#05101e');
  ink.fillStyle=g;ink.fillRect(-450,-450,900,900);
  for(let i=0;i<490;i++){
    ink.fillStyle=i%4?'#adc9e36b':'#f9d7a799';
    ink.fillRect(i*569%899-450,(i*i*139)%907-450,i%3+1,i%3+1);
  }
  circle(ink,0,0,414,'#daa962');
  circle(ink,0,0,419,'#daa96277');
  for(const layer of layers)trace(ink,layer,1);
}
function view(progress){
  c.setTransform(1,0,0,1,0,0);c.drawImage(page,0,0);
  c.setTransform(2,0,0,2,900,900);
  const pen=settings();
  if(layers.length>=limit)return;
  circle(c,0,0,R,'#c2dcf455');
  ticks(c,0,0,R,96,0,11);
  const {x,y,u,v,angle}=trace(c,pen,progress??1,progress===undefined);
  if(progress===undefined)return;
  circle(c,u,v,pen.r,'#eeeeeedf',2);
  ticks(c,u,v,pen.r,pen.r/4,angle,-10);
  c.beginPath();c.moveTo(u,v);c.lineTo(x,y);c.strokeStyle='#ffffffbf';c.stroke();
  circle(c,u,v,5,'white',3);
  circle(c,x,y,10,'white',3);c.fillStyle=pen.tint;c.fill();
}
function refresh(){
  const busy=frame!==null;
  for(const b of document.querySelectorAll('#gears button,#inks button,#reach'))b.disabled=busy;
  for(const id of ['#clear','#undo','#save'])$(id).disabled=busy||!layers.length;
  draw.textContent=busy?'立即完成':'启动绘制';
  draw.disabled=layers.length>=limit;
  $('output').textContent=reach.value+'%　·　'+96/gcd(96,gears[gear])+' 瓣';
  $('[role=status]').textContent='共 '+layers.length+' 层　'+(busy?'描绘中…':draw.disabled?'已叠满，可以收藏了。':'虚线是预览，绘制后收入画中。');
}
function group(id,items,change){
  const buttons=items.map((name,i)=>{
    const b=document.createElement('button');
    if(id==='#inks'){b.style.setProperty('--ink',colors[i]);b.setAttribute('aria-label',name);b.title=name}
    else b.textContent=name;
    b.setAttribute('aria-pressed',i===0);
    b.onclick=()=>{
      buttons.forEach(el=>el.setAttribute('aria-pressed',el===b));
      change(i);refresh();view();
    };
    $(id).append(b);
    return b;
  });
}
group('#gears',gears.map(n=>n+' 齿'),i=>gear=i);
group('#inks',names,i=>color=i);
reach.oninput=()=>{refresh();view()};
function update(){print();refresh();view()}
function finish(){
  cancelAnimationFrame(frame);frame=null;
  layers.push(settings());update();
}
draw.onclick=()=>{
  if(frame!==null||matchMedia('(prefers-reduced-motion: reduce)').matches)return finish();
  const start=performance.now();
  function tick(now){
    const progress=Math.max(0,now-start)/4200;
    if(progress>=1)return finish();
    view(progress);frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);refresh();
};
$('#undo').onclick=()=>{layers.pop();update()};
$('#clear').onclick=()=>{layers.length=0;update()};
$('#save').onclick=()=>{
  const a=document.createElement('a');
  a.href=page.toDataURL();a.download='星轨尺-'+layers.length+'层.png';a.click();
};
update();
