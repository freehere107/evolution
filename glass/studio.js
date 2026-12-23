const $ = s=>document.querySelector(s);
const colors = ['朱砂','杏黄','蜜金','孔雀绿','湖蓝','靛青','藤紫','月白'];
const palettes = [
  ['#f45642','#ff9941','#ffd663','#22c19d','#4ac9de','#3372c1','#a777d4','#fff4d6'],
  ['#bf315b','#ec6345','#ffa444','#108080','#1784b1','#293f92','#7240ae','#d3ccef']
];
const panes=[], history=[];
let selection=0, linked=true, dusk=false;
const message=note=>$('[role=status]').textContent=note;

function svg(parent,tag,attributes){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attributes)) el.setAttribute(k,v);
  parent.append(el);
  return el;
}
for(let i=0;i<60;i++){
  svg($('#grain'),'circle',{cx:i*17%37,cy:i*13%41,r:.5+i%4*.4,fill:i%2?'#ffffff25':'#0716331a'});
}
for(const r of [349,355,362]) svg($('#frame'),'circle',{r});
for(let i=0;i<32;i++){
  svg($('#frame'),'path',{d:'M 0 -349 l 4 -6 -4 -6 -4 6 Z',transform:'rotate('+i*11.25+')',fill:'#ebc478'});
}
for(let i=0;i<4;i++){
  const g=svg($('#frame'),'g',{transform:'rotate('+90*i+')'});
  svg(g,'path',{d:'M -385 -190 V -385 H -190 M -360 -280 Q -300 -300 -280 -360 L -350 -350 Z'});
  svg(g,'circle',{cx:-349,cy:-349,r:9,fill:'#dbac69'});
}

// A curved petal, paired leaves and a crown fit one 45° wedge.
// Shared boundaries keep the lead lines continuous when a sector repeats.
const pattern=[
  ['M 0 -226 Q -78 -127 0 -40 Q 78 -127 0 -226 Z',2],
  ['M 0 -40 Q -78 -127 0 -226 Q -60 -173 -79 -191 L -15.31 -36.96 Z',5],
  ['M 0 -40 Q 78 -127 0 -226 Q 60 -173 79 -191 L 15.31 -36.96 Z',5],
  ['M 0 -226 Q -60 -173 -79 -191 L -107 -258 Q -38 -261 0 -226 Z',3],
  ['M 0 -226 Q 60 -173 79 -191 L 107 -258 Q 38 -261 0 -226 Z',3],
  ['M 0 -226 Q -38 -261 -107 -258 L 0 -320 L 107 -258 Q 38 -261 0 -226 Z',1],
  ['M -107 -258 L -132 -318.67 A 345 345 0 0 1 0 -345 L 0 -320 Z',4],
  ['M 107 -258 L 132 -318.67 A 345 345 0 0 0 0 -345 L 0 -320 Z',4]
];
function pane(parent,d,initial,part){
  const el=svg(parent,'path',{d,role:'button',tabindex:panes.length?-1:0});
  const id=panes.length;
  panes.push({el,part,initial,color:initial});
  svg(parent,'path',{d,fill:'url(#glint)','pointer-events':'none',stroke:'none'});
  el.onclick=()=>paint(id);
  el.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();paint(id);return}
    const delta={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];
    if(!delta)return;
    e.preventDefault();
    const next=panes[(id+delta+panes.length)%panes.length].el;
    next.focus();
  };
  el.onfocus=()=>{
    for(const p of panes)p.el.setAttribute('tabindex',p.el===el?0:-1);
  };
}
for(let n=0;n<8;n++){
  const g=svg($('#panes'),'g',{transform:'rotate('+45*n+')'});
  pattern.forEach(([d,color],i)=>pane(g,d,color,i));
}
pane($('#panes'),'M 0 -43 A 43 43 0 1 0 0 43 A 43 43 0 1 0 0 -43',0,8);

function redraw(){
  const palette=palettes[Number(dusk)];
  panes.forEach(({el,color},i)=>{
    el.dataset.color=color;
    el.setAttribute('fill',palette[color]);
    el.setAttribute('aria-label','第 '+(i+1)+' 片，'+colors[color]);
  });
  $('#sky stop').setAttribute('stop-color',dusk?'#592c55':'#317575');
  $('#sun').setAttribute('aria-pressed',dusk);
  $('#undo').disabled=!history.length;
  $('#reset').disabled=!panes.some(p=>p.color!==p.initial);
  [...$('#colors').children].forEach((b,i)=>{
    b.style.setProperty('--tone',palette[i]);
    b.setAttribute('aria-pressed',selection===i);
  });
}
function change(targets,color){
  if(!targets.length)return message('这里已是'+colors[selection]+'，换一种颜色试试。');
  history.push(targets.map(p=>[p,p.color]));
  if(history.length>100) history.shift();
  targets.forEach(p=>p.color=color??p.initial);
  redraw();
}
function paint(id){
  const targets=panes.filter((p,i)=>(linked?p.part===panes[id].part:i===id)&&p.color!==selection);
  if(targets.length)message('给 '+targets.length+' 片玻璃染上了'+colors[selection]+'。');
  change(targets,selection);
}
colors.forEach((name,i)=>{
  const b=document.createElement('button');
  b.setAttribute('aria-label',name);
  b.title=name;
  b.onclick=()=>{selection=i;redraw();message('已选'+name+'，点按玻璃染色。')};
  $('#colors').append(b);
});
const modes=[...$('#modes').children];
modes.forEach((b,i)=>b.onclick=()=>{
  linked=!i;
  for(const other of modes)other.setAttribute('aria-pressed',b===other);
});
$('#undo').onclick=()=>{
  for(const [p,color] of history.pop())p.color=color;
  redraw();
  message('已撤销上一次改动。');
};
$('#reset').onclick=()=>{
  change(panes.filter(p=>p.color!==p.initial));
  message('已还原配色，可撤销。');
};
$('#sun').onclick=()=>{
  dusk=!dusk;
  redraw();
  message(dusk?'暮色照进窗里。':'晨光照进窗里。');
};
$('input').oninput=e=>{ $('text').textContent=e.target.value.trim()||'玫瑰窗' };
$('#save').onclick=async()=>{
  const source=new XMLSerializer().serializeToString($('svg'));
  const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
  try{
    const image=new Image();
    image.src=url;
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1800;
    canvas.getContext('2d').drawImage(image,0,0,1800,1800);
    const link=document.createElement('a');
    link.download='彩窗-'+(dusk?'暮色':'晨光')+'.png';
    link.href=canvas.toDataURL();
    link.click();
    message('透光画已生成。');
  }catch{
    message('未能生成图片，请重试。');
  }finally{URL.revokeObjectURL(url)}
};
redraw();
message('已选朱砂，试试点金色花瓣。');
