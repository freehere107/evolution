import { orders, complete, legal, transfer, suggest } from './orders.js';

const el = id => document.getElementById(id);
const flavors = {
  A: ['草莓','#d74849','♥'], B: ['薄荷','#138779','◆'],
  C: ['柠檬','#d8880a','★'], D: ['葡萄','#79509a','●']
};
const key = i => 'candy-shop-v1/' + i;
const best = orders.map((_,i) => {
  try {
    const n = Number(localStorage.getItem(key(i)));
    if (Number.isSafeInteger(n) && n > 0) return n;
  } catch {}
  return null;
});
const history = [];
let index, jars, selected;

function sweet(id) {
  const node = document.createElement('i');
  node.style.setProperty('--tone',flavors[id][1]);
  node.dataset.mark = flavors[id][2];
  return node;
}

function start(i) {
  index = i;
  jars = [...orders[i].slice(1),'',''];
  selected = null;
  history.length = 0;
  el('jars').replaceChildren(...jars.map((_,n) => {
    const button = document.createElement('button');
    button.className = 'jar';
    const glass = document.createElement('span');
    glass.className = 'glass';
    const label = document.createElement('b');
    label.textContent = n + 1;
    button.append(glass,label);
    button.onclick = () => pick(n);
    return button;
  }));
  el('key').replaceChildren(...Object.keys(flavors).slice(0,jars.length-2).map(id => {
    const span = document.createElement('span');
    span.append(sweet(id), flavors[id][0]);
    return span;
  }));
  render('每罐装四颗，选一罐开始分糖。');
}

function render(message, target = null) {
  const done = complete(jars);
  for (const [i,button] of [...el('jars').children].entries()) {
    const items = [...jars[i]];
    const label = items.reverse().map(id => flavors[id][0]).join('、');
    button.setAttribute('aria-label',(i+1)+' 号罐，'+(label ? '从上到下 '+label : '空罐'));
    button.firstChild.replaceChildren(...[...jars[i]].map(sweet));
    button.setAttribute('aria-pressed',String(i===selected));
    button.classList.toggle('target',target===i);
    button.disabled = done;
  }
  for (const [i,button] of [...document.querySelector('nav').children].entries()) {
    button.textContent = orders[i][0] + (best[i] ? ' ✓' : '');
    button.setAttribute('aria-current',String(index===i));
  }
  el('order').textContent = orders[index][0];
  el('steps').textContent = history.length + ' 步　最佳 ' + (best[index] || '—');
  el('status').textContent = message;
  el('undo').disabled = !history.length;
  el('hint').hidden = done;
  el('next').hidden = !done || best.every(Boolean);
  el('save').hidden = !best.every(Boolean);
}

function pick(i) {
  if (selected === null || selected === i) {
    selected = selected === i || !jars[i] ? null : i;
    render(selected === null ? '请选择有糖的罐子。' : '拿起了'+flavors[jars[i].at(-1)][0]+'糖，再点一次可放回。');
    return;
  }
  if (!legal(jars,selected,i)) {
    render(jars[i].length === 4 ? '这罐满了，换一罐试试。' : '口味不同，请选空罐或同味糖。');
    return;
  }
  history.push(jars);
  jars = transfer(jars,selected,i);
  selected = null;
  if (complete(jars)) {
    best[index] = Math.min(best[index] || Infinity, history.length);
    try { localStorage.setItem(key(index),best[index]); } catch {}
    render(best.every(Boolean) ? '三单都已装好，可以收藏礼签了！' : '这一单装好了！');
  } else render('已放入 '+(i+1)+' 号罐。');
}

el('undo').onclick = () => {
  jars = history.pop();
  selected = null;
  render('已撤回一步。');
};
el('hint').onclick = () => {
  const move = suggest(jars);
  selected = move?.[0] ?? null;
  if (move) render('已选 '+(selected+1)+' 号罐，点 '+(move[1]+1)+' 号罐放下。',move[1]);
  else render('现在无法分完，试着撤回几步或重来。');
};
el('reset').onclick = () => start(index);
el('next').onclick = () => start(best.findIndex(n => !n));
orders.forEach((_,i) => {
  const button = document.createElement('button');
  button.onclick = () => start(i);
  document.querySelector('nav').append(button);
});
start(0);

el('save').onclick = () => {
  const card = document.createElement('canvas');
  card.width = 1440;
  card.height = 840;
  const ctx = card.getContext('2d');
  ctx.scale(2,2);
  ctx.fillStyle = '#fff5dd';
  ctx.fillRect(0,0,720,420);
  ctx.strokeStyle = '#ad372d';
  ctx.lineWidth = 3;
  ctx.strokeRect(18,18,684,384);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ad372d';
  ctx.font = 'bold 44px serif';
  ctx.fillText('分糖 · 三单礼签',360,94);
  orders.forEach(([name],i) => {
    const x = 150+i*210;
    const [,tone,mark] = Object.values(flavors)[i];
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.arc(x,188,49,0,2*Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fff5dd';
    ctx.fillText(mark,x,203);
    ctx.fillStyle = '#432d28';
    ctx.font = 'bold 26px serif';
    ctx.fillText(name,x,293);
    ctx.font = '21px sans-serif';
    ctx.fillText('最佳 '+best[i]+' 步',x,337);
    ctx.font = 'bold 44px serif';
  });
  const link = document.createElement('a');
  link.download = '分糖-三单礼签.png';
  link.href = card.toDataURL();
  link.click();
};
