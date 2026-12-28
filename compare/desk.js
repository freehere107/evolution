import {compare,merge,runs} from './diff.js';
const $=id=>document.getElementById(id);
const left=$('left'),right=$('right');
const changes=[];
let rows,current,source;
const segmenter=Intl.Segmenter&&new Intl.Segmenter('zh',{granularity:'grapheme'});
const split=s=>segmenter?Array.from(segmenter.segment(s),item=>item.segment):Array.from(s);

function counts(){
  for(const [field,id] of [[left,'lc'],[right,'rc']]){
    const text=field.value;
    $(id).textContent=(text?text.split('\n').length:0)+' 行 · '+text.length+' 字符';
  }
  $('note').textContent='支持中文、代码和空行。可按 Ctrl / ⌘ + Enter 开始。';
}
left.oninput=right.oninput=counts;
$('sample').onclick=()=>{
  left.value='渡口开放通知\n\n开放时间为上午九点至下午四点。\n请在南门排队。\n\n请随身携带纸质船票。\n北汀渡口';
  right.value='渡口开放通知\n\n开放时间为上午八点至下午五点。\n请在东门排队。\n\n电子票也可入场。\n儿童需由家长陪同。\n北汀渡口';
  counts();
};
$('swap').onclick=()=>{[left.value,right.value]=[right.value,left.value];counts()};
$('clear').onclick=()=>{
  left.value=right.value=$('result').value='';
  source=rows=current=null;
  changes.length=0;
  for(const id of ['diff','status','summary','count'])$(id).replaceChildren();
  counts();left.focus();
};
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&!$('editor').hidden&&!e.isComposing){
    e.preventDefault();$('compare').click();
  }
});

function el(tag,cls,text){
  const node=document.createElement(tag);
  node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
}
function focusChange(index,scroll=true){
  if(!changes.length)return;
  changes[current]?.node.classList.remove('current');
  current=(index+changes.length)%changes.length;
  const {node}=changes[current];
  node.classList.add('current');
  $('count').textContent='差异 '+(current+1)+' / '+changes.length;
  if(scroll)node.scrollIntoView({block:'center'});
}
function update(){
  let l=0;
  for(const {row,node} of changes){
    if(row.use==='left')l++;
    for(const side of ['left','right']){
      const btn=node.querySelector('.'+side);
      const value=String(row.use===side);
      if(btn.getAttribute('aria-pressed')!==value)btn.setAttribute('aria-pressed',value);
    }
  }
  $('summary').textContent='已采用左稿 '+l+' 处 · 右稿 '+(changes.length-l)+' 处';
  $('result').value=merge(rows);
  $('status').textContent='';
  $('copy').disabled=!$('result').value;
  $('result').placeholder='合并稿为空';
}

function render(){
  changes.length=0;
  const line={left:0,right:0};
  const budget={left:1500000};
  const fragment=document.createDocumentFragment();
  let equal=[];
  function flush(){
    if(equal.length>7){
      const details=el('details','');
      details.append(el('summary','','展开相同的 '+(equal.length-4)+' 行'),...equal.slice(2,-2));
      fragment.append(...equal.slice(0,2),details,...equal.slice(-2));
    }else fragment.append(...equal);
    equal=[];
  }
  for(const row of rows){
    const node=el('div',row.same?'row':'row change');
    const index=changes.length;
    const inline=!row.same&&row.left&&row.right&&row.left.length+row.right.length<6000
      ?runs(split(row.left),split(row.right),budget):null;
    for(const side of ['left','right']){
      const text=row[side],isLeft=side==='left';
      const box=el(row.same?'div':'button','cell');
      box.dataset.line=text===undefined?'—':++line[side];
      if(!row.same){
        box.classList.add(side);
        box.onclick=()=>{row.use=side;focusChange(index,false);update()};
        box.title='第 '+(index+1)+' 处，采用'+(isLeft?'左':'右')+'稿';
      }
      const span=el('span','');
      if(text===undefined){
        box.classList.add('missing');span.textContent='不保留此行';
      }else if(text==='')span.textContent='↵ 空行';
      else if(inline){
        for(const run of inline){
          const part=(isLeft?run.x:run.y).join('');
          if(part)span.append(run.same?document.createTextNode(part):el('mark','',part));
        }
      }else span.textContent=text;
      box.append(span);node.append(box);
    }
    if(row.same)equal.push(node);
    else{flush();changes.push({row,node});fragment.append(node)}
  }
  flush();$('diff').replaceChildren(fragment);
  for(const id of ['prev','next','allLeft','allRight'])$(id).disabled=!changes.length;
  $('count').textContent='两稿一致';
  update();focusChange(0,false);
}
$('compare').onclick=()=>{
  const a=left.value,b=right.value;
  if(!a&&!b){$('note').textContent='请粘贴至少一份文本，或点击「试用示例」。';return}
  if([a,b].some(s=>s.length>500000||s.split('\n').length>10000)){
    $('note').textContent='每稿最多 50 万字符、1 万行，请分段对照。';return;
  }
  if(!source||a!==source[0]||b!==source[1]){
    source=[a,b];rows=compare(a,b);render();
  }
  $('editor').hidden=true;$('review').hidden=false;
  $('edit').focus({preventScroll:true});window.scrollTo(0,0);
};
$('edit').onclick=()=>{
  $('editor').hidden=false;$('review').hidden=true;
  $('note').textContent='修改原稿后重新对照，将重置之前的选择。';
  left.focus();window.scrollTo(0,0);
};
$('prev').onclick=()=>focusChange(current-1);
$('next').onclick=()=>focusChange(current+1);
for(const side of ['Left','Right'])$('all'+side).onclick=()=>{
  for(const {row} of changes)row.use=side.toLowerCase();
  update();
};
$('copy').onclick=async()=>{
  const result=$('result'),text=result.value;
  try{
    await navigator.clipboard.writeText(text);
    if(result.value===text)$('status').textContent='已复制';
  }catch{
    result.focus();result.select();$('status').textContent='已选中，请手动复制';
  }
};
counts();
