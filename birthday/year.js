const $=id=>document.getElementById(id)
const day=()=>Math.floor(Math.random()*365)
const date=d=>new Date(Date.UTC(2027,0,d+1)).toISOString().slice(5,10).replace('-','/')
const percent=p=>(100*p).toFixed(2)+'%'
const probabilities=[0,0]
for(let i=2;i<=60;i++) probabilities[i]=1-(1-probabilities[i-1])*(366-i)/365
let n=23, birthdays=[], trials=0, hits=0

function portrait(i){
 const hair=['#26234d','#784234','#bd562f','#3c3346','#a37541'][i%5]
 const skin=['#ffc493','#cc815e','#ffe1bb'][i%3]
 const shirt=['#e66057','#4d7cd6','#53a98a','#edad37'][i%4]
 const cut=[
 'M17 35Q10 6 39 6T63 39L51 23Q42 35 17 35',
 'M13 44Q7 9 39 9T68 44L58 44V29H22V44Z',
 'M16 34Q7 20 21 19Q15 6 33 11Q41 0 49 12Q68 8 61 24Q72 30 63 37L53 26Q39 33 16 34',
 'M14 35Q12 10 40 10T65 35L47 21Q43 34 14 35',
 'M14 40Q11 14 33 12L30 5L46 11Q70 13 64 38L55 28H24Z',
 'M14 35Q11 7 39 7T65 34L58 32L53 22L49 31L27 27Z'
 ][i%6]
 return '<svg viewBox="0 0 80 82" aria-hidden="true"><rect y="3" width="80" height="77" rx="8" fill="'+['#ffe3a4','#dceaf5','#fcd4c8','#d4e9d6'][i%4]+'"/>'+
 '<path d="M10 80Q12 59 40 59T70 80" fill="'+shirt+'"/><path d="M28 62L40 73L52 62" fill="#fff9eb"/>'+
 '<g transform="rotate('+((i%7-3)*2)+' 40 40)" fill="'+skin+'"><circle cx="18" cy="43" r="6"/><circle cx="62" cy="43" r="6"/><ellipse cx="40" cy="40" rx="23" ry="24"/>'+
 '<path fill="'+hair+'" d="'+cut+'"/><g fill="#242142"><circle cx="31" cy="40" r="2.3"/><circle cx="49" cy="40" r="2.3"/></g>'+
 '<g fill="none" stroke="#242142" stroke-width="2" stroke-linecap="round">'+
 (i%3===1?'<circle cx="30" cy="41" r="8"/><circle cx="50" cy="41" r="8"/><path d="M38 40h4"/>':'')+
 '<path d="M35 52q5 '+(3+i%5)+' 10 0"/></g></g></svg>'
}

function showClass(){
 const counts=new Map()
 for(const d of birthdays) counts.set(d,(counts.get(d)||0)+1)
 const matches=[...counts].filter(([,v])=>v>1)
 $('summary').textContent=matches.length?'★ 同生日　'+matches.map(([d,v])=>date(d)+' × '+v).join('、'):'这一班，每个人的生日都不同。'
 $('classroom').innerHTML=Array.from({length:n},(_,i)=>{
  const d=birthdays[i], same=counts.get(d)>1
  return '<div class="student'+(same?' match':'')+'" style="--delay:'+i*9+'ms">'+portrait(i)+'<span>'+(d===undefined?'? ?':date(d))+'</span></div>'
 }).join('')
}

const x=i=>36+5*i, y=p=>144-132*p
function chart(){
 const svg=$('chart')
 let marks=''
 for(const p of [0,.5,1])marks+='<text x="30" y="'+(y(p)+4)+'" text-anchor="end">'+p*100+'%</text><path d="M36 '+y(p)+'H336" stroke="#ccc6bf"/>'
 for(const i of [2,10,20,30,40,50,60])marks+='<text x="'+x(i)+'" y="164" text-anchor="middle">'+i+'</text>'
 const line=probabilities.map((p,i)=>x(i)+','+y(p)).slice(2).join(' ')
 svg.innerHTML=marks+'<polyline points="'+line+'" stroke="#2943ad" stroke-width="3" fill="none"/><path d="M'+x(n)+' 144V'+y(probabilities[n])+'" stroke="#2943ad" stroke-dasharray="3 3"/><circle cx="'+x(n)+'" cy="'+y(probabilities[n])+'" r="5" fill="#2943ad"/>'+
 (trials?'<circle cx="'+x(n)+'" cy="'+y(hits/trials)+'" r="7" stroke="#b53327" stroke-width="3" fill="none"/>':'')
 $('observed').textContent=trials?percent(hits/trials):'—'
 $('trials').textContent=trials
 $('hits').textContent=hits
 $('reset').disabled=!trials
}
function reset(){
 trials=hits=0
 chart()
}
function resize(){
 n=Number($('size').value)
 birthdays.length=Math.min(n,birthdays.length)
 while(birthdays.length<n) birthdays.push(day())
 $('n').textContent=n
 $('theory').textContent=percent(probabilities[n])
 $('pairs').textContent=n*(n-1)/2
 $('explain').textContent='只找和你同生日的人，有 '+(n-1)+' 次比较。要找任意一对，就得让每个人都和其他人比一次，再去掉重复的配对。'
 const product=n===2?'364/365':n===3?'364/365 × 363/365':'364/365 × … × '+(366-n)+'/365'
 $('formula').textContent='1 − ('+product+') ≈ '+percent(probabilities[n])
 showClass()
 reset()
}
$('shuffle').onclick=()=>{
 birthdays=Array.from({length:n},day)
 showClass()
}
$('size').oninput=()=>{
 // Keep the slider under the pointer as the class photo above gains or loses rows.
 const top=$('size').getBoundingClientRect().top
 resize()
 window.scrollBy(0,$('size').getBoundingClientRect().top-top)
}
$('simulate').onclick=()=>{
 for(let batch=0;batch<1000;batch++){
  const seen=new Set()
  for(let i=0;i<n;i++){
   const d=day()
   if(seen.has(d)){hits++;break}
   seen.add(d)
  }
 }
 trials+=1000
 chart()
}
$('reset').onclick=reset
$('guess').querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
 $('guess').hidden=true
 $('answer').hidden=$('lab').hidden=$('why').hidden=false
 $('verdict').textContent=(i===1?'猜对了！':'你猜'+button.textContent+'。')+'23 人的概率是 '+percent(probabilities[23])
 $('verdict').focus({preventScroll:true})
 resize()
})
$('size').value=n
showClass()
