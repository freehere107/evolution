import {wall,utc,within,schedule} from './time.js';
const $=id=>document.getElementById(id);
const catalog=new Map();
for(const entry of `上海 Asia/Shanghai
北京 Asia/Shanghai
香港 Asia/Hong_Kong
台北 Asia/Taipei
东京 Asia/Tokyo
首尔 Asia/Seoul
新加坡 Asia/Singapore
曼谷 Asia/Bangkok
孟买 Asia/Kolkata
新德里 Asia/Kolkata
班加罗尔 Asia/Kolkata
加德满都 Asia/Kathmandu
吉隆坡 Asia/Kuala_Lumpur
雅加达 Asia/Jakarta
马尼拉 Asia/Manila
胡志明市 Asia/Ho_Chi_Minh
迪拜 Asia/Dubai
利雅得 Asia/Riyadh
伦敦 Europe/London
巴黎 Europe/Paris
柏林 Europe/Berlin
都柏林 Europe/Dublin
阿姆斯特丹 Europe/Amsterdam
马德里 Europe/Madrid
罗马 Europe/Rome
苏黎世 Europe/Zurich
赫尔辛基 Europe/Helsinki
斯德哥尔摩 Europe/Stockholm
莫斯科 Europe/Moscow
伊斯坦布尔 Europe/Istanbul
纽约 America/New_York
波士顿 America/New_York
华盛顿 America/New_York
芝加哥 America/Chicago
丹佛 America/Denver
洛杉矶 America/Los_Angeles
旧金山 America/Los_Angeles
西雅图 America/Los_Angeles
温哥华 America/Vancouver
多伦多 America/Toronto
墨西哥城 America/Mexico_City
圣保罗 America/Sao_Paulo
布宜诺斯艾利斯 America/Argentina/Buenos_Aires
悉尼 Australia/Sydney
墨尔本 Australia/Melbourne
珀斯 Australia/Perth
阿德莱德 Australia/Adelaide
奥克兰 Pacific/Auckland
檀香山 Pacific/Honolulu
开罗 Africa/Cairo
内罗毕 Africa/Nairobi
约翰内斯堡 Africa/Johannesburg
协调世界时 UTC`.split('\n')){
  const [name,zone]=entry.split(' ');
  catalog.set(name,zone);
}
const known=new Set(catalog.values());
for(const zone of Intl.supportedValuesOf?.('timeZone')||[]){
  if(!known.has(zone))catalog.set(zone.split('/').at(-1).replaceAll('_',' '),zone);
}
const city=name=>({name,zone:catalog.get(name),start:9,end:18});
const key='evolution.meet.v1';
let cities=['上海','伦敦','纽约'].map(city);
const hour=n=>Number.isInteger(n)&&n>=0&&n<24;
try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved)&&saved.length&&saved.length<=8&&
    new Set(saved.map(c=>c.name)).size===saved.length&&
    saved.every(c=>catalog.has(c.name)&&hour(c.start)&&hour(c.end))){
    cities=saved.map(({name,start,end})=>({...city(name),start,end}));
  }
}catch{}
function remember(){
  try{
    localStorage.setItem(key,JSON.stringify(cities));
    $('storage').textContent='城市与工作时间仅保存在当前浏览器。';
  }catch{
    $('storage').textContent='浏览器未允许保存，下次需重新设置。';
  }
}
const date=$('date'),duration=$('duration'),search=$('search'),results=$('results');
const status=document.querySelector('[role=status]');
const now=()=>Math.floor(Date.now()/60000);
const today=()=>wall(now(),cities[0].zone).date;
const short=d=>d.slice(5).replace('-','/');
function span(from,to,full=false){
  const change=from.offset!==to.offset;
  const stamp=x=>x.time+(change?' '+utc(x.offset):'');
  return (full?from.date+' ':'')+stamp(from)+' – '+(from.date===to.date?'':to.date+' ')+stamp(to)+
    (full&&!change?'  '+utc(from.offset):'');
}
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function button(text,label,fn){
  const b=el('button',text);
  b.setAttribute('aria-label',label);b.title=label;b.onclick=fn;
  return b;
}
let slots,selected,lines;
function find(){
  results.replaceChildren();results.hidden=false;
  const term=search.value.trim().toLowerCase().replaceAll(' ','_');
  if(cities.length>=8){results.append(el('p','最多对照 8 座城市，请先移除一座。'));return}
  for(const [name,zone] of catalog){
    if(cities.some(c=>c.name===name)||!(name+' '+zone).toLowerCase().replaceAll(' ','_').includes(term))continue;
    const b=button(name,'添加 '+name,()=>{
      cities.push(city(name));search.value='';results.hidden=true;refresh();
    });
    b.append(el('small',zone));results.append(b);
  }
  if(!results.children.length)results.append(el('p','没有匹配项，请试试英文时区名。'));
}
search.oninput=search.onfocus=search.onclick=find;
search.onkeydown=e=>{
  if(e.key==='Enter'&&!results.hidden)results.querySelector('button')?.click();
};
$('picker').onkeydown=e=>{if(e.key==='Escape'){search.focus();results.hidden=true}};
document.addEventListener('pointerdown',e=>{if(!$('picker').contains(e.target))results.hidden=true});
document.addEventListener('focusin',e=>{if(!$('picker').contains(e.target))results.hidden=true});
function hours(city,field){
  const select=el('select',undefined,field);
  select.setAttribute('aria-label',city.name+(field==='start'?'上班':'下班'));
  for(let h=0;h<24;h++)select.add(new Option(String(h).padStart(2,'0')+':00',h));
  select.value=city[field];
  select.onchange=()=>{
    city[field]=+select.value;refresh();
    lines[cities.indexOf(city)].label.querySelector('.'+field).focus();
  };
  return select;
}
function renderRow(city,i){
  const label=el('div',undefined,'label');
  const name=button(city.name,'设为基准城市 '+city.name,()=>{
    if(i===0)return;
    const previous=slots[selected];
    const day=previous.rows[i].from.date;
    cities.unshift(...cities.splice(i,1));
    if(day>=date.min&&day<=date.max)date.value=day;
    refresh();
    const same=slots.findIndex(s=>s.t===previous.t);
    if(same!==-1)choose(same,true);
    else{
      const nearest=slots.reduce((a,b)=>Math.abs(a.t-previous.t)<=Math.abs(b.t-previous.t)?a:b);
      choose(slots.indexOf(nearest),true);
      $('help').textContent='原时刻 '+previous.rows[i].from.time+' 不在半小时格，已就近调整为 '+nearest.rows[0].from.time+'。';
    }
    lines[0].label.querySelector('.anchor').focus();
  });
  name.className='anchor';
  const remove=button('×','移除 '+city.name,()=>{cities.splice(i,1);refresh()});
  remove.className='remove';
  remove.disabled=cities.length===1;
  const hoursBox=el('div',undefined,'hours');
  hoursBox.append(hours(city,'start'),'–',hours(city,'end'));
  const moment=el('div',undefined,'moment');
  const tag=el('small');
  const area=el('div',undefined,'identity');
  area.append(name,tag,remove,hoursBox);
  label.append(area,moment);
  const strip=el('div',undefined,'strip');
  slots.forEach(({rows},j)=>{
    const {from}=rows[i];
    const cell=button(from.time,city.name+' '+from.date+' '+from.time+' '+utc(from.offset),()=>choose(j));
    cell.className=within(from.hour,city)?'on':'';
    cell.tabIndex=-1;
    strip.append(cell);
  });
  const row=el('div',undefined,'row city');
  row.append(label,strip);$('cities').append(row);
  return {label,tag,moment,strip};
}
const instructions=$('help').textContent;
function choose(j,center=false){
  if(selected!==j||!center)$('help').textContent=instructions;
  selected=j;status.textContent='';
  const slot=slots[j];
  const chosen=slot.rows.map(({from,to,missed},i)=>{
    const line=lines[i];
    line.tag.textContent=utc(from.offset);
    line.moment.replaceChildren(el('small',short(from.date)+(missed?' · 休息':' · 工作')),el('b',from.time));
    line.moment.classList.toggle('warning',!!missed);
    line.moment.title=span(from,to,true);
    return cities[i].name+'  '+span(from,to,true);
  });
  for(const strip of [$('slots'),...lines.map(l=>l.strip)]){
    [...strip.children].forEach((b,k)=>{
      b.classList.toggle('active',k>=j&&k<j+duration.value/30);
      b.setAttribute('aria-pressed',k===j);
    });
  }
  for(const b of $('suggestions').children)b.setAttribute('aria-pressed',+b.dataset.index===j);
  $('count').textContent=slot.conflicts?slot.conflicts+' 地超出工作时间':'全员在工作时间';
  $('count').className=slot.conflicts?'warning':'';
  $('invite').rows=cities.length+1;
  $('invite').value=['会议时间（'+duration.value+' 分钟）',...chosen].join('\n');
  const scroller=$('scroll'), cell=$('slots').children[j];
  const left=cell.offsetLeft,available=scroller.clientWidth-$('axis').offsetWidth;
  const width=cell.offsetWidth;
  // Keep an integer number of columns at either end, even after a resize.
  $('grid').style.paddingRight=(width-available%width)%width+'px';
  if(center||left<scroller.scrollLeft||left+cell.offsetWidth>scroller.scrollLeft+available){
    scroller.scrollLeft=Math.max(0,left-Math.floor((available-width)/2/width)*width);
  }
}
function refresh(){
  $('help').textContent=instructions;
  remember();
  if(!date.validity.valid)date.value=today();
  $('prev').disabled=date.value===date.min;$('next').disabled=date.value===date.max;
  slots=schedule(date.value,cities,+duration.value);
  if(!slots.length){date.value=today();return refresh()}
  $('axis').textContent='基准 · '+cities[0].name+'  /  '+slots.length/2+' 小时';

  $('slots').replaceChildren();$('cities').replaceChildren();
  slots.forEach(({rows},i)=>{
    const {from}=rows[0];
    const b=button(from.time,cities[0].name+' '+from.time+' '+utc(from.offset),()=>choose(i));
    $('slots').append(b);
  });
  lines=cities.map(renderRow);
  const future=slots.filter(s=>s.t>=now());
  const ranked=future.length?future:slots.slice();
  ranked.sort((a,b)=>a.conflicts-b.conflicts||a.outside-b.outside||a.cost-b.cost||a.t-b.t);
  const best=ranked[0].conflicts;
  $('explain').textContent=cities[0].name+' 时间 · '+(future.length?'':'已过去 · ')+
    (best?'无共同空档，按冲突城市数和超时分钟排序。':'以下时段均在各地工作时间内。');
  $('suggestions').replaceChildren();
  for(const s of ranked.filter(s=>s.conflicts===best).slice(0,4)){
    const j=slots.indexOf(s),{from,to}=s.rows[0];
    const ambiguous=slots.some(x=>x!==s&&x.rows[0].from.time===from.time);
    const text=span(from,to)+(ambiguous&&from.offset===to.offset?' '+utc(from.offset):'');
    const b=button(text,'选择 '+text,()=>choose(j,true));
    b.dataset.index=j;
    b.append(el('span',best?best+' 地超时 '+s.outside+' 分钟':'全部适合'));
    $('suggestions').append(b);
  }
  choose(slots.indexOf(ranked[0]),true);
}
date.onchange=duration.onchange=refresh;
$('today').onclick=()=>{date.value=today();refresh()};
for(const [id,step] of [['prev',-1],['next',1]])$(id).onclick=()=>{date.stepUp(step);refresh()};
$('copy').onclick=async()=>{
  const text=$('invite').value;
  try{
    await navigator.clipboard.writeText(text);
    if($('invite').value===text)status.textContent='邀请已复制';
  }catch{
    $('invite').focus();$('invite').select();status.textContent='请手动复制选中文字';
  }
};
date.value=today();refresh();
window.addEventListener('resize',()=>choose(selected,true));
