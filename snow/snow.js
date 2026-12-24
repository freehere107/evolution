const $ = selector=>document.querySelector(selector);
const canvas=$('canvas'), input=$('input'), copy=$('textarea');
const ctx=canvas.getContext('2d');
const still=document.createElement('canvas');
still.width=canvas.width;
still.height=canvas.height;
const c=still.getContext('2d');
c.scale(2,2);
const buttons=[...$('#scenes').children];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const turn=Math.PI*2;
let scene=0,seed,frame;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
const say=text=>$('[role=status]').textContent=text;

function fill(ink,x,y,w,h){
  c.fillStyle=ink;
  c.fillRect(x,y,w,h);
}
function oval(ink,x,y,w,h=w){
  c.beginPath();c.ellipse(x,y,w,h,0,0,turn);c.fillStyle=ink;c.fill();
}
function shape(ink,path){
  c.fillStyle=ink;
  c.fill(new Path2D(path));
}
function gradient(y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function fir(x,y,h){
  c.save();c.translate(x,y);c.scale(h/100,h/100);
  fill('#102d41',-3,-17,6,17);
  for(let j=0;j<5;j++){
    c.save();c.translate(0,-100+j*15);c.scale(.48+.14*j,1);
    shape('#113e52','M0 0 Q8 20 28 32 Q0 40 -28 32 Q-8 21 0 0');
    shape('#cbe1ea','M0 -3 Q7 15 23 25 L10 21 L5 25 L-4 20 L-20 24 Q-6 11 0 -3');
    c.restore();
  }
  c.restore();
}
function house(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  fill('#a3422d',-64,-66,128,66);
  shape('#772d2b','M-64 0V-66L-19 -113L26 -66V0Z');
  fill('#562729',37,-124,15,42);
  fill('#eef9ff',34,-128,21,7);
  shape('#254059','M-20 -110H19L42 -60H-18Z');
  shape('#f6fcff','M-82 -57L-27 -123H31L85 -57H21L-19 -102L-63 -57Z');
  fill('#4a2630',-30,-44,22,44);
  for(const k of [-49,10,47]){
    fill('#ffcf65',k-8,-45,16,22);
    fill('#8f4130',k,-45,2,22);
    fill('#8f4130',k-8,-37,16,2);
  }
  oval('#ffcc63',-19,-71,9);
  c.restore();
}
function lighthouse(){
  shape('#ffe69e60','M441 347L32 160V357Z');
  shape('#e3e4dd','M421 371H481L506 552H395Z');
  shape('#cc402a','M415 412H487L492 448H409Z M404 485H497L503 522H399Z');
  fill('#142a43',413,361,76,12);
  fill('#ffda75',426,327,50,34);
  for(const x of [424,449,474]) fill('#172b40',x,327,5,34);
  shape('#982528','M410 328L451 294L492 328Z');
  fill('#162d45',444,386,14,16);
  shape('#214051','M65 690L392 535L493 542L540 515L725 637V765H80Z');
  shape('#f1f2ee','M266 596L392 529L493 538L540 508L660 590L548 541L460 582L390 552Z');
}
function compose(){
  seed=723;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===scene));
  fill(gradient(0,900,'#0c243d','#205461','#082337'),0,0,800,900);
  for(let i=0;i<360;i++)oval('#f3e8c666',rand()*800,rand()*900,rand()*1.9);
  oval('#08193088',400,754,301,28);
  c.save();
  c.beginPath();c.arc(400,381,332,0,turn);c.clip();
  fill(gradient(52,452,'#091a41',['#406392','#258889','#506999'][scene],'#ffc685'),0,0,800,800);
  for(let i=0;i<160;i++)oval('#fffbe3cc',rand()*800,rand()*404,rand()*2);
  c.shadowBlur=100;c.shadowColor='#ffd38e';
  oval('#fff0bf',scene===2?316:509,208,58);
  c.shadowBlur=0;
  for(let j=0;j<2;j++){
    c.save();c.translate(0,j*63);
    shape(j?'#284768':'#737c99','M26 433L184 277L230 311L343 240L515 390L607 291L770 390V604H26Z');
    shape(j?'#82aac5':'#ffd9ba','M230 311L343 240L415 303L342 273L317 300L316 282Z');
    c.restore();
  }
  for(let i=0;i<39;i++)fir(70+i*17,487+rand()*24,39+rand()*90);
  fill(gradient(483,141,'#719ab2','#0e3555'),0,483,800,300);
  for(let i=0;i<180;i++)fill('#fff9ce88',rand()*800,486+rand()*140,12+rand()*56,2);
  if(scene===2)lighthouse();
  else{
    shape('#c4dfe8','M0 536Q240 445 434 514T800 462V800H0Z');
    if(scene===0){
      house(290,505,.76);house(482,559,1.35);
      fir(180,551,202);fir(636,564,221);
    }else{
      for(const [x,h] of [[236,220],[539,207],[404,297],[645,157]])fir(x,548,h);
      for(let i=0;i<53;i++){
        const y=rand()*213;
        oval(i%2?'#ffe36f':'#ff814b',404+(rand()-.5)*y*.53,298+y,4);
      }
      c.save();c.translate(404,251);
      shape('#ffcf5b','M0 -34L9 -9L33 0L9 9L0 34L-9 9L-33 0L-9 -9Z');c.restore();
    }
  }
  shape('#effbff','M0 534Q216 509 386 576T800 536V808H0Z');
  shape('#b3d1e4','M0 632Q193 678 466 605T800 558V808H0Z');
  fir(246,637,172);fir(307,654,111);fir(592,631,135);
  const glass=c.createRadialGradient(400,381,229,400,381,332);
  glass.addColorStop(0,'#ffffff00');glass.addColorStop(.86,'#b5edf725');glass.addColorStop(1,'#e3ffffa6');
  oval(glass,400,381,332);
  shape('#ffffff55','M117 313Q158 131 351 89Q174 156 117 313');
  c.restore();
  c.beginPath();c.arc(400,381,332,0,turn);c.strokeStyle='#d7ffffac';c.lineWidth=4;c.stroke();
  shape(gradient(665,92,'#d17e46','#532631','#9b4d2f'),'M188 668H612L656 744Q400 785 144 744Z');
  for(const y of [667,739]) fill('#ffcd77',y===667?183:143,y,y===667?434:514,7);
  c.textAlign='center';c.fillStyle='#ffe4a0';c.font='bold 30px serif';
  c.fillText(buttons[scene].textContent,400,715);
  c.font='40px serif';c.fillStyle='#ffefca';
  c.fillText(input.value.trim()||input.placeholder,400,845,728);
  cancelAnimationFrame(frame);
  snow(0);
}

seed=42;
const flakes=Array.from({length:220},()=>[rand()*664,rand()*664,1+rand()*4,rand()*turn]);
function snow(t){
  ctx.drawImage(still,0,0);
  ctx.save();ctx.scale(2,2);
  ctx.beginPath();ctx.arc(400,381,330,0,turn);ctx.clip();
  ctx.fillStyle='#ffffffdf';ctx.beginPath();
  for(const [x,y,r,a] of flakes){
    const px=68+x+Math.sin(t*turn+a)*65*Math.sin(t*Math.PI);
    const py=49+(y+664*t-Math.sin(Math.PI*t)*r*80+664)%664;
    ctx.moveTo(px+r,py);ctx.arc(px,py,r,0,turn);
  }
  ctx.fill();ctx.restore();
}
function shake(){
  cancelAnimationFrame(frame);
  say('雪落在'+buttons[scene].textContent+'，随时可以保存这一刻。');
  if(reduced.matches){ snow(.5);return }
  const start=performance.now();
  function tick(now){
    const t=Math.max(0,Math.min(1,(now-start)/4050));
    snow(t);
    if(t<1)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
function edit(){
  history.replaceState(null,'',location.pathname);
  copy.hidden=true;
  compose();
  say('点水晶球，让雪再下一次。');
}
buttons.forEach((b,i)=>b.onclick=()=>{scene=i;edit()});
input.oninput=edit;
$('#globe').onclick=$('#shake').onclick=shake;
$('#save').onclick=()=>{
  const link=document.createElement('a');
  link.download='掌心雪-'+buttons[scene].textContent+'.png';
  link.href=canvas.toDataURL();link.click();
  say('已生成雪景明信片。');
};
$('#share').onclick=async()=>{
  const url=new URL(location.href);
  url.hash='snow1/'+scene+'/'+encodeURIComponent(input.value);
  history.replaceState(null,'',url);
  try{
    await navigator.clipboard.writeText(url.href);
    say('已复制链接，打开就能看到这场雪。');
  }catch{
    if(location.href!==url.href)return;
    copy.hidden=false;copy.value=url.href;copy.select();say('复制下方链接，把这场雪送出去。');
  }
};
function load(){
  scene=0;input.value='';copy.hidden=true;
  const parts=/^#snow1\/([012])\/(.{0,264})$/.exec(location.hash);
  if(parts){
    try{
      const text=decodeURIComponent(parts[2]);
      if(text.length<=22&&!/[\r\n]/.test(text)){
        scene=Number(parts[1]);input.value=text;
        compose();shake();return;
      }
    }catch{}
  }
  compose();
  say(location.hash?'链接不完整，可以重新选景。':'点水晶球，让雪落下来。');
}
window.onhashchange=load;
load();
