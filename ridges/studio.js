import { seasonalPrint } from './seasons.js';
import {original, render, bounds, left, right} from './scene.js';

const canvas=document.querySelector('.workspace canvas');
const ctx=canvas.getContext('2d');
const el=id=>document.getElementById(id);
const tools=[...el('tools').children];
const colors=[...el('colors').children];
const history=[];
let state=original();
let layer=0;
let drag=null;
let cursor=null;
let frame;
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));

function paint() {
  cancelAnimationFrame(frame);
  render(ctx,state,el('title').value.trim(),el('artist').value.trim());
  if(cursor) {
    ctx.beginPath();
    ctx.arc(...cursor,8,0,Math.PI*2);
    ctx.lineWidth=4;
    ctx.strokeStyle='white';
    ctx.stroke();
    ctx.lineWidth=2;
    ctx.strokeStyle='#8e381c';
    ctx.stroke();
  }
  colors.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===state.palette)));
  el('undo').disabled=!history.length;
}

function schedule() {
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(paint);
}

function remember() {
  if(history.length===40) history.shift();
  history.push(structuredClone(state));
  el('status').textContent='';
}

function constrain(x,y) {
  if(layer===3) return [clamp(x,84,816),clamp(y,83,135)];
  return [clamp(x,left,right),clamp(y,...bounds[layer])];
}

// Interpolate every crossed column, tapering the ends into the old ridge.
function mark(point,previous=point) {
  if(layer===3) {
    state.sun=point;
  } else {
    const row=state.rows[layer];
    const [a,b]=point[0]<previous[0] ? [point,previous] : [previous,point];
    for(let x=Math.max(left,a[0]-42);x<=Math.min(right,b[0]+42);x++) {
      const pos=clamp(x,a[0],b[0]);
      const y=a[0]===b[0] ? point[1] : a[1]+(b[1]-a[1])*(pos-a[0])/(b[0]-a[0]);
      const weight=(1+Math.cos(Math.PI*(x-pos)/42))/2;
      row[x-left]+=(y-row[x-left])*weight;
    }
  }
  schedule();
}

function position(event) {
  const box=canvas.getBoundingClientRect();
  return [Math.round((event.clientX-box.left)*900/box.width),
          Math.round((event.clientY-box.top)*675/box.height)];
}

canvas.onpointerdown=event=>{
  if(drag || event.button!==0) return;
  const [x,y]=position(event);
  if(x<left || x>right || y<34 || y>560) return;
  canvas.setPointerCapture(event.pointerId);
  cursor=null;
  remember();
  drag={id:event.pointerId,point:constrain(x,y)};
  mark(drag.point);
};
canvas.onpointermove=event=>{
  if(drag?.id!==event.pointerId) return;
  const next=constrain(...position(event));
  mark(next,drag.point);
  drag.point=next;
};
canvas.onlostpointercapture=()=>{drag=null;};
canvas.onblur=()=>{cursor=null;schedule();};
canvas.onkeydown=event=>{
  const step={ArrowUp:[0,-10],ArrowDown:[0,10],ArrowLeft:[-20,0],ArrowRight:[20,0]}[event.key];
  if(!step && event.key!==' ' && event.key!=='Enter') return;
  event.preventDefault();
  cursor??=layer===3 ? [...state.sun] : [450,state.rows[layer][416]];
  if(step) {
    cursor=constrain(cursor[0]+step[0],cursor[1]+step[1]);
    schedule();
  } else {
    remember();
    mark(cursor);
  }
};
tools.forEach((button,i)=>{
  button.onclick=()=>{
    if(drag) return;
    layer=i;
    tools.forEach((item,j)=>item.setAttribute('aria-pressed',String(i===j)));
    el('guide').textContent=i===3 ? '在天空中点按或拖动，移动日月。' :
      '在画面上划一笔，改变'+button.textContent+'的轮廓。';
  };
});
colors.forEach((button,i)=>{
  button.onclick=()=>{
    if(drag || state.palette===i) return;
    remember();
    state.palette=i;
    paint();
  };
});
el('undo').onclick=()=>{
  if(!history.length || drag) return;
  state=history.pop();
  el('status').textContent='已撤回上一步。';
  paint();
};
el('reset').onclick=()=>{
  if(drag) return;
  remember();
  state=original();
  paint();
};
el('title').oninput=el('artist').oninput=schedule;
el('save').onclick=()=>{
  cursor=null;
  paint();
  const link=document.createElement('a');
  link.download=(el('title').value.trim() || '山外有山')+'-叠山.png';
  link.href=canvas.toDataURL('image/png');
  link.click();
  el('status').textContent='已生成 1800 × 1350 的风景版画。';
};
paint();


const seasons = [...document.querySelectorAll('.choices button')];
const workspace = document.querySelector('.workspace');
function showSeason(index) {
  const label = index ? seasons[index].textContent + '景' : '四季屏风';
  seasonalPrint(el('print'), state, el('title').value.trim(), el('artist').value.trim(), index);
  seasons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
  el('collect').textContent = '收藏' + label + ' ↓';
  el('print').setAttribute('aria-label', label);
  el('result').textContent = '';
}
seasons.forEach((button, i) => button.onclick = () => showSeason(i));

el('fold').onclick = () => {
  if (drag) return;
  workspace.hidden = true;
  el('gallery').hidden = false;
  el('guide').textContent = '点选季节，展开整幅山景。';
  showSeason(0);
  seasons[0].focus({preventScroll: true});
  document.querySelector('main').scrollIntoView();
};
el('edit').onclick = () => {
  el('gallery').hidden = true;
  workspace.hidden = false;
  tools[layer].click();
  el('fold').focus({preventScroll: true});
  document.querySelector('main').scrollIntoView();
};
el('collect').onclick = () => {
  const link = document.createElement('a');
  const label = el('print').getAttribute('aria-label');
  link.download = (el('title').value.trim() || '山外有山') + '-' + label + '.png';
  link.href = el('print').toDataURL();
  link.click();
  el('result').textContent = '已生成 1800 × 1350 的' + label + '。';
};
