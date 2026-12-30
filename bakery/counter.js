import {studio} from './art.js';
const $=id=>document.getElementById(id);
const names=['圆包','法棍','牛角'];
export const wishes=[0,2,1,2,0,1,0].map(i=>names[i]);
export const buyers=(day,bake)=>bake?(bonus(bake)?5:0)+(names[bake.kind]===wishes[day]?3:0):0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const bench=$('bench'),shapes=[...$('shapes').children];
const paint=studio($('kitchen'),shapes.map(b=>b.querySelector('canvas')));
const state={};
let frame,start,pressed;
function render(now){
  cancelAnimationFrame(frame);
  const burning=state.stage==='oven';
  if(burning){
    if(!reduced.matches)state.heat=Math.max(0,Math.min(1,(now-start)/5000));
    $('needle').style.left=state.heat*100+'%';
    $('target').textContent=state.heat<.6?'还在膨胀':state.heat<=.86?'金黄！快出炉':'火候偏深';
  }
  paint(state,reduced.matches?999:now-pressed,reduced.matches?0:now/365);
  if(!reduced.matches&&(burning&&state.heat<1||state.stage==='knead'||(state.stage==='ready'&&now-pressed<550)||state.stage==='done'||state.stage==='sold')){
    frame=requestAnimationFrame(render);
  }
}
function controls(){
  const {stage,kind,hits,heat}=state;
  const gold=(stage!=='sold'||state.hand)&&heat>=.6&&heat<=.86;
  const name=names[kind];
  $('action').textContent={
    knead:'点面团揉一揉　'+hits+' / 3',ready:'把'+name+'送进烤箱 →',oven:reduced.matches?'点这里加热':'点这里出炉！',
    done:name+' · '+(gold?'金黄出炉！':'普通出炉')+'　去定价 →',sold:'今日出炉　'+name
  }[stage];
  $('tip').textContent={
    knead:'挑个造型，揉三下，再烤到金黄。',ready:'烤到绿色区出炉，多来 5 位客人，口碑 +3。',
    oven:reduced.matches?'点烤箱逐步加热，进入绿色区按「出炉」。':'等指针进入绿色区，点烤箱取出面包。',
    done:'今日顾客 +'+buyers(state.day,state)+'，口碑 +'+(gold?3:0)+'。现在可以开门啦！',
    sold:state.hand?'手作多来 '+buyers(state.day,state)+' 人，口碑额外 +'+(gold?3:0)+'。':'今天由店员代烤。'
  }[stage];
  $('meter').hidden=stage!=='oven';
  $('take').hidden=stage!=='oven'||!reduced.matches;
  bench.disabled=stage==='sold';
  $('open').disabled=stage==='oven';
  $('open').textContent=stage==='done'?'开门卖面包 →':'快速营业 · 跳过手作';
  shapes.forEach((b,i)=>{
    b.disabled=!['knead','ready'].includes(stage);
    b.setAttribute('aria-pressed',i===kind);
  });
  $('shapes').hidden=stage==='sold';
  render(performance.now());
}
export function resetKitchen(closed,bake,day){
  Object.assign(state,{day,hand:!!bake,stage:closed?'sold':'knead',hits:0,kind:bake?.kind??0,heat:bake?.heat??.7});
  pressed=-1000;controls();
}
export const batch=()=>state.stage==='done'?{kind:state.kind,heat:state.heat}:null;
export const bonus=b=>b&&b.heat>=.6&&b.heat<=.86;
export const label=b=>b?names[b.kind]+(bonus(b)?' · 金黄':' · 普通'):'快速营业';
function take(){
  if(!reduced.matches)state.heat=Math.min(1,(performance.now()-start)/5000);
  state.stage='done';controls();
  bench.dispatchEvent(new Event('baked'));
  bench.focus({preventScroll:true});
}
bench.onclick=()=>{
  if(state.stage==='done'){
    $('qty').focus({preventScroll:true});
    $('plan').scrollIntoView({block:'center'});
    return;
  }
  if(state.stage==='knead'){
    pressed=performance.now();
    if(++state.hits===3)state.stage='ready';
  }else if(state.stage==='ready'){
    state.stage='oven';start=performance.now();state.heat=0;
  }else if(state.stage==='oven'){
    if(!reduced.matches)return take();
    state.heat=Math.min(1,state.heat+.2);
  }
  controls();
};
$('take').onclick=take;
shapes.forEach((b,i)=>b.onclick=()=>{state.kind=i;controls()});
reduced.onchange=()=>{
  if(state.stage==='oven')start=performance.now()-state.heat*5000;
  controls();
};
