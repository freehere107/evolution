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
const forecast=()=>days[log.length][2]+(rep-50)/4;
function trade(q,p){
  if(!Number.isInteger(q)||q%5||q<5||q>60||expense(q)>cash||
    !Number.isInteger(p)||p<4||p>10||log.length>=7)return false;
  const demand=Math.max(5,Math.round(forecast()*(1-.14*(p-6)))+days[log.length][3]);
  const sold=Math.min(q,demand), income=sold*p, cost=expense(q);
  const delta=(sold===demand?4:-Math.ceil(10*(1-sold/demand)))+2*(6-p);
  cash+=income-cost;
  rep=Math.max(0,Math.min(100,rep+delta));
  log.push([names[log.length],q,p,demand,sold,q-sold,income,cost,income-cost,cash,rep]);
  return true;
}
function restore(){
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(!saved||!Array.isArray(saved.orders)||saved.orders.length>7)return;
    for(const pair of saved.orders)if(!Array.isArray(pair)||!trade(pair[0],pair[1]))break;
    closed=log.length===7||!!(log.length&&saved.closed);
    if(Number.isSafeInteger(saved.best))best=saved.best;
  }catch{$('storage').textContent='进度仅在本页保留'}
}
function persist(){
  try{
    localStorage.setItem(key,JSON.stringify({orders:log.map(row=>row.slice(1,3)),closed,best}));
  }catch{$('storage').textContent='进度仅在本页保留'}
}
const signed=n=>n>0?'+'+n:String(n);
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
  if(!closed){
    $('traffic').textContent='按 6 元定价，预计约 '+Math.round(forecast())+' 位买家。';
    for(const o of $('qty').options)o.disabled=expense(+o.value)>cash;
    $('qty').value=Math.min(last?.[1]??25,Math.floor((cash-10)/10)*5);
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
  document.querySelector('tbody').replaceChildren(...log.map(row=>{
    const tr=document.createElement('tr');
    for(const value of row)tr.insertCell().textContent=value;
    return tr;
  }));
}
$('qty').onchange=quote;
$('plan').onsubmit=e=>{
  e.preventDefault();
  if(closed||!trade(+$('qty').value,+$('price').value))return;
  if(log.length===7)best=Math.max(best??-Infinity,cash-initial);
  closed=true;persist();render();$('outcome').focus();
};
function morning(){
  closed=false;persist();render();$('qty').focus({preventScroll:true});
  $('week').scrollIntoView({block:'nearest'});
}
$('next').onclick=morning;
$('restart').onclick=()=>{cash=initial;rep=50;log=[];morning()};
restore();render();
