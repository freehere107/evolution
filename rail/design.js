import { adjacent, build, invitation, readLine } from './line.js';
import { drawMap } from './view.js';

const el = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
let path = [], stations = [];
const finished = () => path.length > 0 && path.at(-1) % 6 === 5;
const cells = Array.from({length: 30}, (_, i) => {
  const button = document.createElement('button');
  button.onclick = () => choose(i);
  el('tiles').append(button);
  return button;
});

function choose(i) {
  if (finished()) {
    if (stations.includes(i)) stations = stations.filter(n => n !== i);
    else if (stations.length < 5) stations.push(i);
    else {
      el('status').textContent = '最多设五站，点已有车站可取消。';
      return;
    }
  } else path.push(i);
  render();
}

function refreshLink() {
  const url = invitation(path, stations, el('title').value.trim());
  const valid = finished() && readLine(new URL(url).hash);
  el('send').disabled = !valid;
  el('link').hidden = true;
  el('notice').textContent = '';
  if (valid) el('test').href = url;
  else el('test').removeAttribute('href');
}

function render() {
  const done = finished();
  const trip = {path, stations, twists: [], planning: true};
  drawMap(canvas, trip, build(trip), null, null, 0);
  let choices = 0;
  cells.forEach((button, i) => {
    const available = done ? path.slice(1, -1).includes(i) :
      !path.length ? i % 6 === 0 : !path.includes(i) && adjacent(i, path.at(-1));
    button.disabled = !available;
    if (available) choices++;
    const label = done ? stations.includes(i) ? '撤站' : '设站' : path.length ? '铺轨' : '起点';
    button.setAttribute('aria-label', '第 ' + (Math.floor(i / 6) + 1) + ' 行第 ' + (i % 6 + 1) + ' 列，' + label);
    button.textContent = available && !done ? '+' : '';
  });
  el('clear').disabled = el('undo').disabled = !path.length;
  let message = '点左边任意一个加号，选定起点。';
  if (done) message = '已铺 ' + path.length + ' 格，设了 ' + stations.length + ' 站。点中间的轨道增减车站，须设 1 至 5 站。';
  else if (!choices) message = '前面没有空格了，退一格再换方向。';
  else if (path.length) message = '已铺 ' + path.length + ' 格，点加号继续。';
  el('status').textContent = message;
  refreshLink();
}

el('undo').onclick = () => {
  path.pop();
  stations = stations.filter(n => path.includes(n));
  render();
};
el('clear').onclick = () => { path = []; stations = []; render(); };
el('sample').onclick = () => {
  path = [18,19,20,14,8,7,1,2,3,9,15,21,27,28,22,16,17];
  stations = [7,21,16];
  render();
};
el('title').oninput = refreshLink;
el('send').onclick = async () => {
  const url = el('test').href;
  try {
    await navigator.clipboard.writeText(url);
    if (url === el('test').href) el('notice').textContent = '挑战链接已复制，可以寄给朋友了。';
  } catch {
    if (url !== el('test').href) return;
    el('link').hidden = false;
    el('link').value = url;
    el('link').select();
    el('notice').textContent = '请复制下面的链接。';
  }
};
render();
