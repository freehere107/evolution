import {resetKitchen,batch,bonus,label,wishes,buyers} from './counter.js';
const bakes=[];
const $=id=>document.getElementById(id);
const days=[
  ['晴朗','通勤的人从街角经过，赶着买早餐。',25,2,'隔壁办公室加了两份早餐。'],
  ['小雨','露天市集暂停，街上冷清了些。',19,-3,'有三位常客改坐了公交。'],
  ['放晴','附近的学校今天办运动会。',36,4,'接力队又来了四个人。'],
  ['大风','临街的施工围挡挡住了招牌。',22,-4,'四位路人走错了街。'],
  ['多云','电影院开了新片，晚场会有客人。',32,0,'散场时间正合适。'],
  ['晴朗','周末早市开张，整条街都在排队。',49,5,'一队骑手带来五份订单。'],
  ['阵雨','图书馆的读书会移到了店门口。',39,-2,'两位读者提前离场。']
];
const names=[...'一二三四五六日'].map(d=>'周'+d);
const key='evolution.bakery.v1';
const initial=165;
let cash=initial,rep=50,best=null,closed=false,log=[];
for(let n=5;n<=60;n+=5)$('qty').add(new Option(n,n));
for(let n=4;n<=10;n++)$('price').add(new Option(n,n));
$('qty').value='25';
$('price').value='6';
const expense=q=>10+2*q;
const forecast=(day,reputation)=>days[day][2]+(reputation-50)/4;
const capacity=money=>Math.min(60,Math.floor((money-10)/10)*5);
function settle(day,money,reputation,q,p,bake){
  const demand=Math.max(5,Math.round(forecast(day,reputation)*(1-.14*(p-6)))+days[day][3])+buyers(day,bake);
  const sold=Math.min(q,demand), income=sold*p, cost=expense(q);
  const delta=(sold===demand?4:-Math.ceil(10*(1-sold/demand)))+2*(6-p)+(bonus(bake)?3:0);
  const score=Math.max(0,Math.min(100,reputation+delta));
  return [names[day],q,p,demand,sold,q-sold,income,cost,income-cost,money+income-cost,score];
}
function trade(q,p,bake){
  if(!Number.isInteger(q)||q%5||q<5||q>60||expense(q)>cash||
    !Number.isInteger(p)||p<4||p>10||log.length>=7)return false;
  if(!bake||![0,1,2].includes(bake.kind)||!Number.isFinite(bake.heat)||bake.heat<0||bake.heat>1)bake=null;
  const row=settle(log.length,cash,rep,q,p,bake);
  bakes.push(bake);
  cash=row[9];rep=row[10];
  log.push(row);
  return true;
}
function restore(){
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(!saved||!Array.isArray(saved.orders)||saved.orders.length>7)return;
    for(const pair of saved.orders)if(!Array.isArray(pair)||!trade(pair[0],pair[1],pair[2]))break;
    closed=log.length===7||!!(log.length&&saved.closed);
    if(Number.isSafeInteger(saved.best))best=saved.best;
  }catch{$('storage').textContent='进度仅在本页保留'}
}
function persist(){
  try{
    localStorage.setItem(key,JSON.stringify({orders:log.map((row,i)=>bakes[i]?[row[1],row[2],bakes[i]]:row.slice(1,3)),closed,best}));
  }catch{$('storage').textContent='进度仅在本页保留'}
}
const signed=n=>n>0?'+'+n:String(n);
function estimate(){
  const demand=Math.round(forecast(log.length,rep))+buyers(log.length,batch());
  $('traffic').textContent='按 6 元定价，预计约 '+demand+' 位买家。';
}
$('bench').addEventListener('baked',estimate);
function quote(){
  const q=+$('qty').value;
  $('cost').textContent='材料 '+2*q+' 元 ＋ 店租 10 元，预付后余 '+(cash-expense(q))+' 元';
}
function render(){
  const i=log.length-Number(closed),done=log.length===7;
  const [weather,event,,,surprise]=days[i];
  $('week').replaceChildren(...names.map((d,j)=>{
    const b=document.createElement('span');b.textContent=d;
    b.className=j===i?'today':j<i?'past':'';
    return b;
  }));
  $('date').textContent='第 '+(i+1)+' 天　/　'+names[i]+(closed?' 收市':' 清晨');
  $('cash').textContent=cash;$('rep').textContent=rep;
  $('weather').textContent=weather;
  $('event').textContent=closed?surprise:event;
  $('receipt').hidden=!closed;$('plan').hidden=closed;
  $('next').hidden=!closed||done;
  $('report').hidden=!done;
  const last=log.at(-1);
  resetKitchen(closed,bakes[i],i);
  $('wish').textContent=closed?label(bakes[i])+'　·　售出 '+last[4]+' 个':names[i]+'　街坊想吃「'+wishes[i]+'」　选中多来 3 人';
  if(!closed){
    estimate();
    for(const o of $('qty').options)o.disabled=expense(+o.value)>cash;
    $('qty').value=Math.min(last?.[1]??25,capacity(cash));
    $('price').value=last?.[2]??6;
    quote();
  }else{
    const [,q,p,demand,sold,waste,income,cost,gain]=last;
    $('traffic').textContent='来了 '+demand+' 位买家，'+(waste?'剩下 '+waste+' 个面包。':q===demand?'刚好卖完。':(demand-sold)+' 人没买到。');
    $('outcome').textContent='今日净利 '+signed(gain)+' 元';
    $('detail').textContent='售出 '+sold+' 个 × '+p+' 元，收入 '+income+' 元，成本 '+cost+' 元。';
    $('reaction').textContent='口碑 '+signed(rep-(log.at(-2)?.[10]??50))+' 点。'+(q<demand?'缺货让客人失望。':p>7?'有人嫌贵。':'街坊满意而归。');
  }
  if(done){
    const sum=k=>log.reduce((total,row)=>total+row[k],0);
    const profit=cash-initial;
    $('title').textContent='七日净利 '+signed(profit)+' 元';
    $('totals').textContent='共卖出 '+sum(4)+' 个，报损 '+sum(5)+' 个，错过 '+(sum(3)-sum(4))+' 位顾客。';
    $('record').textContent='本机最佳净利 '+best+' 元。'+(sum(5)>sum(3)-sum(4)?'下周试试少烤一些，减少报损。':sum(3)>sum(4)?'对照缺货日，试试增产或调价。':'供需正好，再试试另一种定价。');
  }
  $('empty').hidden=!!last;$('scroll').hidden=!last;
  document.querySelector('#ledger tbody').replaceChildren(...log.map(row=>{
    const tr=document.createElement('tr');
    for(const value of row)tr.insertCell().textContent=value;
    return tr;
  }));
}
$('qty').onchange=quote;
$('plan').onsubmit=e=>{
  e.preventDefault();
  if(closed||!trade(+$('qty').value,+$('price').value,batch()))return;
  if(log.length===7)best=Math.max(best??-Infinity,cash-initial);
  closed=true;persist();render();$('outcome').focus({preventScroll:true});$('station').scrollIntoView({block:'nearest'});
};
function morning(){
  closed=false;persist();render();$('bench').focus({preventScroll:true});
  $('station').scrollIntoView({block:'start'});
}
$('next').onclick=morning;
$('restart').onclick=()=>{cash=initial;rep=50;log=[];bakes.length=0;closeTrial();morning()};

// Trial orders keep their requested quantities. A later cash shortage can
// reduce production temporarily without losing the player's intended order.
let trial,day=0;
const undo=[];
const originalOrders=()=>log.map(row=>row.slice(1,3));
function simulate(){
  let money=initial,reputation=50;
  return trial.map(([q,p],i)=>{
    const row=settle(i,money,reputation,Math.min(q,capacity(money)),p,bakes[i]);
    money=row[9];reputation=row[10];
    return row;
  });
}
function showTrial(){
  const sim=simulate(),row=sim[day],actual=log[day];
  const sum=(list,k)=>list.reduce((s,r)=>s+r[k],0);
  const metrics=[['整周净利',8,'元'],['周末口碑',10,'点'],['整周报损',5,'个']];
  $('impact').replaceChildren(...metrics.map(([label,k,unit])=>{
    const value=list=>k===10?list[6][10]:sum(list,k);
    const old=value(log),next=value(sim);
    const card=document.createElement('div'),big=document.createElement('strong'),small=document.createElement('small');
    big.textContent=next+' '+unit;
    small.textContent='原 '+old+' ('+signed(next-old)+')';
    card.append(label,big,small);
    return card;
  }));
  const limits=[];
  $('trialRows').replaceChildren(...sim.map((r,i)=>{
    const delta=r[8]-log[i][8],btn=$('pick').children[i];
    btn.textContent=names[i]+'\n'+signed(delta);
    btn.setAttribute('aria-pressed',day===i);
    btn.className=delta>0?'up':delta<0?'down':'';
    if(r[1]<trial[i][0])limits.push(names[i]+'从 '+trial[i][0]+' 减到 '+r[1]+' 个');
    const tr=document.createElement('tr');
    if(i===day)tr.className='chosen';
    tr.insertCell().textContent=names[i];
    for(const k of [1,2,3,5,8,9,10]){
      const cell=tr.insertCell(),old=log[i][k];
      cell.dataset.original=old;cell.dataset.value=r[k];
      cell.textContent=old===r[k]?r[k]:old+' → '+r[k];
      if(old!==r[k])cell.className='changed';
    }
    return tr;
  }));
  $('limits').textContent=limits.length?'现金不足，已减产：'+limits.join('，')+'。':'';
  $('original').textContent=names[day]+' · '+days[day][0]+' · '+label(bakes[day])+'　原烤 '+actual[1]+' 个，每个 '+actual[2]+' 元';
  $('trialQty').value=trial[day][0];$('trialPrice').value=trial[day][1];
  const after=sim[6][9]-cash-(row[9]-actual[9]);
  $('effect').textContent='实际烤 '+row[1]+' 个，售出 '+row[4]+' 个。当天净利变化 '+signed(row[8]-actual[8])+' 元，收市口碑变化 '+signed(row[10]-actual[10])+' 点。'+
    (day<6?'余下 '+(6-day)+' 天合计净利变化 '+signed(after)+' 元。':'');
  $('undo').disabled=!undo.length;
  $('reset').disabled=trial.every(([q,p],i)=>q===log[i][1]&&p===log[i][2]);
}
for(const [i,name] of names.entries()){
  const b=document.createElement('button');
  b.textContent=name;
  b.onclick=()=>{day=i;showTrial()};
  $('pick').append(b);
}
function editTrial(next){
  undo.push({trial,day});
  if(undo.length>100)undo.shift();
  trial=next;showTrial();
}
for(const [id,source] of [['trialQty','qty'],['trialPrice','price']]){
  for(const o of $(source).options)$(id).add(new Option(o.text,o.value));
  $(id).onchange=()=>editTrial(trial.map((pair,i)=>i===day?[+$('trialQty').value,+$('trialPrice').value]:pair));
}
$('undo').onclick=()=>{
  ({trial,day}=undo.pop());showTrial();
};
$('reset').onclick=()=>editTrial(originalOrders());
function closeTrial(){
  $('lab').hidden=true;
  $('replay').setAttribute('aria-expanded','false');
  trial=null;undo.length=0;day=0;
}
$('replay').onclick=()=>{
  if(!trial)trial=originalOrders();
  $('lab').hidden=false;
  $('replay').setAttribute('aria-expanded','true');
  showTrial();
  $('labTitle').focus({preventScroll:true});
  $('lab').scrollIntoView();
};
$('back').onclick=()=>{
  $('lab').hidden=true;
  $('replay').setAttribute('aria-expanded','false');
  $('replay').focus();
  $('report').scrollIntoView();
};
restore();render();
