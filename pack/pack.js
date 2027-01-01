const $ = s=>document.querySelector(s)
const names=['随身包','行李箱'], scenes=['海边','徒步','出差','寒冷']
const stock=[
 ['身份证',0,'card'],['手机',0,'phone'],['钥匙',0,'key'],['充电线',0,'cord'],
 ['上衣',1,'shirt','',n=>Math.ceil(n/2)],['袜子',1,'sock','',n=>n],['内裤',1,'brief','',n=>n],['牙刷',1,'brush'],
 ['泳衣',1,'brief','海边'],['墨镜',0,'glasses','海边'],['防晒霜',0,'tube','海边徒步'],
 ['水壶',0,'bottle','徒步'],['雨衣',1,'shirt','徒步'],['登山袜',1,'sock','徒步'],
 ['电脑',0,'pc','出差'],['电源适配器',0,'cord','出差'],['衬衫',1,'shirt','出差',n=>Math.ceil(n/2)],
 ['保暖外套',1,'shirt','寒冷'],['厚袜子',1,'sock','寒冷',n=>Math.ceil(n/2)],['润唇膏',0,'tube','寒冷']
].map(([name,bag,icon,forTags,suggest],i)=>({id:'s'+i,name,bag,icon,forTags,suggest}))

const paths={
 card:'M3 9H37V31H3ZM8 16H16V24H8ZM21 16H31M21 22H28',
 phone:'M11 3H29Q32 3 32 7V33Q32 37 29 37H11Q8 37 8 33V7Q8 3 11 3M17 7H23M17 33H23',
 key:'M18 23A11 11 0 1 1 23 18L36 31 31 36 27 32 24 34 21 30 23 28ZM10 10H15V15H10Z',
 cord:'M8 8V2M15 8V2M5 8H18V18H5ZM12 18V26A9 9 0 1 0 30 26V19M26 19V10H34V19Z',
 shirt:'M13 5Q20 17 27 5L38 12 33 21 29 18V35H11V18L7 21 2 12ZM20 15V28',
 sock:'M15 4H31V26Q31 37 21 37H7Q0 30 8 25L15 22ZM15 11H31M9 25L15 37M24 36Q21 27 31 24',
 brief:'M3 12H37L34 21Q26 20 24 31H16Q14 20 6 21ZM4 17H36',
 brush:'M12 26L30 5 36 10 18 31 11 37 5 33ZM22 14L15 9 22 2 29 7',
 glasses:'M2 14H17V20Q10 33 2 20ZM23 14H38V20Q31 33 23 20ZM17 17H23',
 tube:'M9 5H31L26 29H14ZM14 29H26V36H14ZM14 15H26',
 bottle:'M14 5H26V11L30 16V35H10V16L14 11ZM14 11H26M10 19H30V29H10Z',
 pc:'M6 8H34V26H6ZM6 26L2 32H38L34 26ZM18 17H22',
 box:'M4 11L20 4 36 11V30L20 37 4 30ZM4 11L20 18 36 11M20 18V37M12 8L28 15V22'
}
function picture(key){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 40 40')
 svg.setAttribute('aria-hidden','true')
 const color=['#ffac82','#95d9fa','#ffda56','#9be6c8'][Object.keys(paths).indexOf(key)%4]
 svg.innerHTML='<path stroke="#103d36" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="'+color+'" d="'+paths[key]+'"/>'
 return svg
}
const key='pack.v1'
let state={days:3,tags:[],qty:{},done:{},custom:[],serial:0}
try{Object.assign(state,JSON.parse(localStorage.getItem(key)))}catch{}
const days=$('#days'),tags=$('#tags'),lists=$('#lists')
for(let i=1;i<=30;i++)days.add(new Option(i,i))
days.value=state.days
days.onchange=()=>{state.days=Number(days.value);render()}
function button(text,cls,action,label){
 const b=document.createElement('button')
 b.textContent=text
 b.className=cls
 if(label)b.setAttribute('aria-label',label)
 b.onclick=action
 return b
}
scenes.forEach(name=>tags.append(button(name,'',()=>{
 if(state.tags.includes(name))state.tags=state.tags.filter(t=>t!==name)
 else state.tags.push(name)
 render()
})))
let timer
function toast(msg){
 clearTimeout(timer)
 $('#toast').textContent=msg
 timer=setTimeout(()=>$('#toast').textContent='',2300)
}
function visible(){
 return stock.filter(x=>(!x.forTags||state.tags.some(t=>x.forTags.includes(t)))
   &&!state.custom.some(c=>x.name===c.name&&x.bag===c.bag)).concat(state.custom)
}
function qty(x){return state.qty[x.id]??(x.suggest?.(state.days)??1)}
function packed(x){return qty(x)>0&&state.done[x.id]>=qty(x)}
function count(items){return items.filter(packed).length+' / '+items.filter(qty).length}
function fly(el){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!el.animate)return
 const obj=el.cloneNode(true),a=el.getBoundingClientRect(),b=$('#fill').parentNode.getBoundingClientRect()
 obj.style.cssText='position:fixed;z-index:5;pointer-events:none;width:34px;left:'+a.left+'px;top:'+a.top+'px'
 document.body.append(obj)
 const anim=obj.animate([{transform:'scale(1)'},{transform:'translateY(-16px) scale(1.4) rotate(15deg)',offset:.28},
 {transform:'translate('+(b.left+b.width/2-a.left)+'px,'+(b.top-a.top-15)+'px) scale(.15)',opacity:.2}],{duration:530,easing:'ease-in-out'})
 anim.onfinish=anim.oncancel=()=>obj.remove()
}
function row(x){
 const el=document.createElement('div'),q=qty(x),icon=picture(x.icon)
 el.className='item'+(!q?' skip':'')
 el.id=x.id
 const check=button('','check',()=>{
  if(!packed(x))fly(icon)
  state.done[x.id]=packed(x)?0:q
  render()
 })
 check.disabled=!q
 check.setAttribute('aria-pressed',packed(x))
 const name=document.createElement('span')
 name.textContent=x.name
 if(state.done[x.id]>0&&!packed(x)&&q){
  const remaining=document.createElement('small')
  remaining.textContent='还差 '+(q-state.done[x.id])
  name.append(remaining)
 }
 check.append(icon,name)
 const num=document.createElement('span')
 num.className='qty'
 num.textContent=q
 function adjust(n){
  state.qty[x.id]=q+n
  if(!state.qty[x.id])state.done[x.id]=0
  render()
 }
 const minus=button('−','minus',()=>adjust(-1),'减少'+x.name)
 minus.disabled=!q
 const plus=button('＋','plus',()=>adjust(1),'增加'+x.name)
 plus.disabled=q>=99
 el.append(check,minus,num,plus)
 if(x.id.startsWith('c')&&!q){
  const remove=button('移除','',()=>{
   state.custom=state.custom.filter(t=>t.id!==x.id)
   delete state.qty[x.id];delete state.done[x.id]
   render()
  },'移除'+x.name)
  el.replaceChild(remove,minus)
 }
 return el
}
function render(){
 const focused=document.activeElement
 const id=focused.closest('.item')?.id
 const items=visible()
 for(const b of tags.children)b.setAttribute('aria-pressed',state.tags.includes(b.textContent))
 lists.replaceChildren()
 names.forEach((title,bag)=>{
  const group=items.filter(x=>x.bag===bag),article=document.createElement('article')
  const h=document.createElement('h2'),small=document.createElement('small')
  small.textContent=count(group)
  h.append(title,small)
  article.append(h,...group.map(row))
  lists.append(article)
 })
 if(id&&focused.className)$('#'+id+' .'+focused.className)?.focus({preventScroll:true})
 const total=items.filter(qty).length,done=items.filter(packed).length
 $('#count').textContent=!total?'还没有物品':done===total?'装好啦，出发！':'已装 '+count(items)+' 项'
 $('#fill').style.width=(total?100*done/total:0)+'%'
 $('#copy').disabled=done===total
 try{localStorage.setItem(key,JSON.stringify(state))}catch{$('#save').textContent='当前浏览器无法保存，刷新会清空进度'}
}
$('main > form').onsubmit=e=>{
 e.preventDefault()
 const name=$('#custom').value.trim(),bag=Number($('#bag').value)
 if(!name)return toast('请填写物品名')
 const existing=visible().find(x=>x.name===name&&x.bag===bag)
 if(existing){
  toast('已在清单中，可直接调整数量')
  $('#'+existing.id+' .plus').focus()
  return
 }
 state.custom.push({id:'c'+(++state.serial),icon:'box',name,bag})
 $('#custom').value=''
 render()
 toast('已添加到'+names[bag])
}
$('#copy').onclick=async()=>{
 const left=visible().filter(x=>qty(x)&&!packed(x))
 const text=names.map((name,i)=>{
  const lines=left.filter(x=>x.bag===i).map(x=>x.name+' × '+(qty(x)-(state.done[x.id]||0)))
  return lines.length?[name,...lines].join('\n'):''
 }).filter(Boolean).join('\n\n')
 try{await navigator.clipboard.writeText(text);toast('已复制未装清单')}
 catch{$('textarea').value=text;$('#manual').showModal();$('textarea').select()}
}
const reset=$('dialog')
$('#reset').onclick=()=>{reset.returnValue='';reset.showModal()}
reset.onclose=()=>{if(reset.returnValue==='ok'){state.done={};render();toast('可以重新装包了')}}
render()
