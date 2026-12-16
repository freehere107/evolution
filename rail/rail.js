import { drawMap, saveTicket } from './view.js';

const trips = [
  { name: '鹿溪', path: [12,13,7,8,9,15,16,17], stations: [8], twists: [13,9,16] },
  { name: '松原', path: [18,19,13,7,1,2,8,14,15,21,22,16,10,11], stations: [7,21], twists: [19,7,1,8,15,22,10] },
  { name: '云顶', path: [6,7,13,12,18,24,25,26,20,14,8,2,3,4,10,9,15,21,27,28,22,16,17], stations: [18,8,15], twists: [7,13,18,24,26,14,2,4,10,15,27,22,16] }
];
const el = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const offsets = [-6,1,6,-1];
const directions = ['上','右','下','左'];
const key = 'valley-rail-v1';
const records = trips.map((trip, i) => {
  try {
    const value = Number(localStorage.getItem(key+i));
    if (Number.isSafeInteger(value) && value > 0) return value;
  } catch {}
  return null;
});
let current, trip, track, moves, busy, arrived, wrong, train;
const tiles = Array.from({length:30}, (_,i) => {
  const button = document.createElement('button');
  button.onclick = () => rotate(i);
  el('tiles').append(button);
  return button;
});

function build(trip) {
  const track = Array(30).fill(null);
  trip.path.forEach((cell,i,path) => {
    const entry = i === 0 ? 3 : offsets.indexOf(path[i-1]-cell);
    const exit = i === path.length-1 ? 1 : offsets.indexOf(path[i+1]-cell);
    const twist = trip.twists.includes(cell) ? (cell % 3 + 1) : 0;
    const straight = (exit+2)%4 === entry;
    const spin = straight && twist ? 1 : twist;
    track[cell] = { ports: [(entry+spin)%4,(exit+spin)%4], home:[entry,exit] };
  });
  return track;
}

function load(i) {
  current=i;
  trip=trips[i];
  track=build(trip);
  moves=0;
  busy=arrived=false;
  wrong=train=null;
  el('name').textContent = trip.name+'线';
  el('status').textContent = '转好轨道，按「发车」试跑。';
  for (const [index,button] of [...document.querySelector('nav').children].entries()) {
    button.setAttribute('aria-current',String(i===index));
  }
  update();
}

function rotate(i) {
  if (busy || arrived || !track[i]) return;
  track[i].ports = track[i].ports.map(p => (p+1)%4);
  moves++;
  wrong=null;
  el('status').textContent='已转动，随时可以试跑。';
  update();
}

// Trace only the actual rail connections. The layout never wraps across rows.
function trace() {
  const route=[];
  let cell=trip.path[0], entry=3;
  while (track[cell] && track[cell].ports.includes(entry)) {
    const exit=track[cell].ports.find(d=>d!==entry);
    route.push({cell,entry,exit});
    if (cell===trip.path.at(-1) && exit===1) {
      const skipped=trip.stations.find(stop=>!route.some(r=>r.cell===stop));
      if (skipped===undefined) return {route, fault:null};
      return {route, fault:skipped, missed:true};
    }
    const next=cell+offsets[exit];
    if ((exit===1 && cell%6===5) || (exit===3 && cell%6===0) || !track[next]) break;
    entry=(exit+2)%4;
    cell=next;
  }
  return {route, fault:cell};
}

function hint() {
  const cell=trip.path.find(i=>!track[i].home.every(p=>track[i].ports.includes(p)));
  if (cell===undefined) {
    el('status').textContent='全线已接通，可以发车。';
    return;
  }
  track[cell].ports=[...track[cell].home];
  moves++;
  wrong=null;
  update();
  el('status').textContent='已接好第 '+(Math.floor(cell/6)+1)+' 行第 '+(cell%6+1)+' 列。';
}

function update() {
  drawMap(canvas,trip,track,wrong,train,current);
  for (const [i,button] of tiles.entries()) {
    const piece=track[i];
    button.hidden=!piece;
    button.style.gridArea=(Math.floor(i/6)+1)+' / '+(i%6+1);
    button.disabled=busy || arrived;
    if (!piece) continue;
    const description=piece.ports.map(p=>directions[p]).join('通');
    const role=trip.stations.includes(i)?'经停站':i===trip.path[0]?'起点':i===trip.path.at(-1)?'终点':'';
    button.setAttribute('aria-label','第 '+(Math.floor(i/6)+1)+' 行第 '+(i%6+1)+' 列，'+role+description+'，转动');
  }
  el('moves').textContent='调整 '+moves+' 次';
  el('stops').textContent='经停 '+trip.stations.length+' 站';
  el('go').textContent=busy?'行驶中…':arrived?(current<2?'下一程 →':'再走一遍'):'发车 →';
  el('go').disabled=el('reset').disabled=busy;
  el('hint').disabled=busy || arrived;
  for (const btn of document.querySelector('nav').children) btn.disabled=busy;
  el('save').disabled=!records.some(Boolean);
  el('score').textContent=records.filter(Boolean).length+' / 3';
  el('marks').replaceChildren(...trips.map((t,i)=>{
    const mark=document.createElement('span');
    mark.textContent=t.name;
    if (records[i]) {
      mark.className='done';
      mark.append(document.createElement('br'),records[i]+' 次');
    }
    return mark;
  }));
}

function depart() {
  if (arrived) return load((current+1)%3);
  busy=true;
  wrong=null;
  const {route,fault,missed}=trace();
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:270;
  const start=performance.now();
  update();
  function frame(now) {
    const progress=duration?Math.max(0,(now-start)/duration):route.length;
    if (progress < route.length) {
      train={...route[Math.floor(progress)],t:progress%1};
      drawMap(canvas,trip,track,null,train,current);
      const stops=route.slice(0,Math.floor(progress)).filter(r=>trip.stations.includes(r.cell)).length;
      el('status').textContent='已经过 '+stops+' / '+trip.stations.length+' 站。';
      requestAnimationFrame(frame);
      return;
    }
    busy=false;
    train=null;
    wrong=fault;
    if (fault!==null) {
      el('status').textContent=missed?'漏掉红框内的经停站，请重新安排路线。':'第 '+(Math.floor(fault/6)+1)+' 行第 '+(fault%6+1)+' 列断轨了，调整红框处再试。';
    } else {
      arrived=true;
      train={...route.at(-1),t:.54};
      records[current]=Math.min(records[current] || Infinity,moves);
      try { localStorage.setItem(key+current,records[current]); } catch {}
      el('status').textContent=records.every(Boolean)?'三站印章已集齐！可以保存全程纪念票。':trip.name+'到站，纪念票已盖章。';
    }
    update();
  }
  requestAnimationFrame(frame);
}

trips.forEach((trip,i)=>{
  const button=document.createElement('button');
  button.textContent=trip.name;
  button.onclick=()=>load(i);
  document.querySelector('nav').append(button);
});
el('go').onclick=depart;
el('hint').onclick=hint;
el('reset').onclick=()=>load(current);
el('save').onclick=()=>saveTicket(trips,records);
load(0);
