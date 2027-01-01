const homes = [
  ['301','小满的纸星星', '妈妈开六路夜班车，跨年不能回家。小满想让她一抬头就看见家，剪了颗星星。隔壁说，这么小，马路上哪看得见？','小满把纸样递过墙去。回来时，纸上多了五道折痕。她趴在玻璃上，数着街角一辆辆蓝色的车。','蓝巴士慢下来，车灯眨了两下。小满知道这是什么意思。每次妈妈下班，进门前都敲两下。'],
  ['302','老周的裁缝铺','老周在收针。听完小满的主意，他翻出一大卷金黄的窗帘边角料，给楼下打了个电话。','一块纸样，六颗布星。老周咬断线头，把最后一颗从阳台吊给楼下的阿禾。','老周第一次觉得，这块被客人嫌太亮的金布，用在这里刚刚好。'],
  ['202','阿禾的花房','阿禾给最后一盆薄荷换了土。电话里老周问，有没有一根能从三楼垂到一楼的绳子？','晾衣绳不够长，阿禾索性拆了牵牛花架。花藤像她一样，挤在窗边看星星往下落。','阿禾用藤蔓把布星绑在玻璃上。风吹一下，星星就向街上招一次手。'],
  ['102','修灯的吴伯','吴伯在给台灯换灯泡。窗前突然悬下一根绿绳，绳头扎着张小纸条。','“能不能让星星发光？”吴伯把柜子里的小夜灯都拿出来，发现还差两个。他敲开了对面的门。','六盏灯同时点亮。吴伯抬抬眼镜，悄悄关了台灯。还是星光好看。'],
  ['101','小夏的厨房','弟弟端着汤锅，说要等开夜班车的林阿姨回来吃。小夏一算，还要再煮两小时呢。','小夏把两个充电露营灯给了吴伯。汤锅开始咕嘟，她托弟弟上楼问问，车还有几站？','小夏把火拧小。车过了这条街，再绕一圈就收班了。林阿姨的碗搁在最暖和的地方。'],
  ['201','拍照的阿树','阿树每天对着路口拍一张照片。翻遍这一年的底片，竟然有三百多张，都有那辆蓝巴士。','“下一站！”阿树守着相机，朝楼上喊。小满的脚步声咚咚咚，一路蹦到了窗边。','快门响过，照片上有六颗星。还有第七颗，是驾驶座旁边，小满去年挂上去的那一颗。']
]
const $ = s => document.querySelector(s)
const clock = ['21:00','23:50','00:00']
let hour = 0, current = 0
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('')
const rect = (x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`
const dot = (x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const line = (d,c,w=2)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`
const path = (d,c)=>`<path d="${d}" fill="${c}"/>`
const dark='#342238', wood='#863e38', gold='#ffbf50', ivory='#fff4c7', skin='#f99d65', teal='#22636a'
const group = (x,y,art,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`
const star = (x,y,s)=>group(x,y,`<g class="star">${path("M0-24L7-8 24-7 11 5 15 22 0 13-15 22-11 5-24-7-7-8Z",gold)}${path("M0-18L4-4 17-4 7 3 10 15 0 9-10 15-7 3-17-4-4-4Z",ivory)}</g>`,s)
function resident(i) {
  const hair = [dark,'#f0dec7',wood,'#d4ceaf',dark,dark][i]
  const shirt = ['#e54c3e',teal,'#d55139','#384566','#31847a','#bf5435'][i]
  const face = dot(0,-50,19,hair) + dot(1,-47,16,skin)
    + path('M-17-48Q-16-71 1-67Q21-67 18-48Q13-50 8-58Q0-50-17-48',hair)
    + dot(-5,-46,1.7,dark)+dot(9,-46,1.7,dark)+dot(-11,-41,3,'#f27755')
    + line('M0-40q3 3 6 0',dark,1.5)
    + ([1,3].includes(i)?line('M-11-47a6 6 0 1 0 12 0a6 6 0 1 0-12 0M4-47a6 6 0 1 0 12 0a6 6 0 1 0-12 0M1-47h3',dark,1.5):'')
    + (i===0?dot(-17,-62,8,hair)+dot(16,-62,8,hair):i===2?dot(0,-68,10,hair):'')
  const arms=hour===2?'M-12-23Q-28-26-33-44M12-23Q28-26 34-44':hour?'M-12-23L-25-13M12-23L28-32':'M-12-23L-23-10M12-23L24-11'
  return group(hour===2?75:88,94,
    rect(-18,-34,36,49,shirt,14)+line('M-14-30Q0-12 14-30',ivory,4)
    + '<g class="nod">'+face+line(arms,shirt,11)+dot(hour===2?-33:-24,hour===2?-45:-10,5,skin)
    +dot(hour===2?34:hour?29:24,hour===2?-45:hour?-33:-11,5,skin)+'</g>',i===0?.84:1)
}
function plant(x,y,size){
  return group(x,y,'<g class="sway">'+path('M0 0Q-37-8-27-30Q-12-30 0 0Q-17-45 3-52Q18-42 0 0Q11-38 25-32Q29-11 0 0','#246454')
    +line('M0 3L1-37M0 0L-18-20M0 0L18-19','#81ad68')+'</g>'+path('M-16-4H16L11 17H-11Z','#be4b33')+rect(-17,-5,34,6,gold),size)
}
function props(i){
  switch(i){
    case 0: return path('M26 79l43 3-6 11H20Z',ivory)+star(39,80,.37)+dot(58,89,4,teal)+dot(68,88,4,teal)+line('M58 88L81 79M68 88L53 77',dark)
    case 1: return rect(18,86,49,6,dark)+path('M21 88V62Q21 55 29 55H59V73H50V66H35V88Z',teal)+dot(28,64,6,gold)+line('M54 72v11',dark)+rect(31,51,8,6,wood)
    case 2: return plant(35,80,.7)+plant(159,99,1.05)+plant(130,87,.38)
    case 3: return line('M30 90L17 65 36 49',dark,5)+path('M28 57L40 42 57 58Z',teal)+dot(45,59,6,hour===2?wood:ivory)+rect(22,87,23,6,dark)+repeat(3,k=>dot(110+k*14,85,6,k<hour+1?ivory:gold))
    case 4: return '<g class="sway">'+line('M29 71q8-8 0-16t0-16M43 68q8-7 0-14t0-14',ivory,3)+'</g>'+rect(16,70,41,22,'#a12b32',6)+rect(9,71,55,5,dark,2)+rect(120,80,32,12,ivory,9)
    case 5: return line('M45 76L33 113M45 76L58 113M45 76V115',dark,4)+rect(25,55,40,24,dark,4)+rect(34,50,17,8,dark)+dot(45,67,10,'#6c8093')+dot(45,67,7,'#132438')+dot(42,64,2,'white')
  }
}
function room(i){
  const wall=['#e58761','#e8a04d','#76b295','#be7968','#e8b668','#648798'][i]
  const shelf=rect(8,46,44,4,wood)+repeat(5,k=>rect(12+7*k,26+k%3*3,6,20-k%3*3,[teal,ivory,wood,gold,dark][k]))
  const lamp=line('M98 0V14',dark)+dot(98,18,7,ivory)+path('M84 17L91 8H105L112 17Z',wood)
  return '<svg aria-hidden="true" viewBox="0 0 200 124">'+rect(0,0,200,124,wall)
    + repeat(12,k=>rect(k*17,0,2,110,'#ffffff18'))+rect(0,0,200,124,['#ffeeae22','#99383633','#20234970'][hour])
    +rect(0,97,200,27,wood)+line('M0 108H200M0 118H200','#612f38')+lamp
    +rect(130,14,49,51,wood)+rect(133,17,43,45,'#31356a')+dot(164,27,7,ivory)
    +path('M133 61V44H144V49H157V39H167V45H176V61Z','#171e40')+line('M154 16V63M132 39H178',wood)
    +(i===2?plant(35,40,.65)+rect(9,50,52,5,wood):i===3?'':shelf)
    +(i!==2?plant(166,97,.62):'') +resident(i)
    +(i===5?'':rect(14,92,137,9,wood)+rect(18,101,9,21,dark)+rect(134,101,9,21,dark)+rect(14,92,137,3,gold))
    +props(i)+(hour===1?star(i===2?116:133,76,.53):hour===2?star(147,45,1.21):'')
    +path('M0 0H27Q25 33 8 70Q20 88 16 124H0ZM200 0H174Q177 44 191 68Q181 94 185 124H200Z',[wood,teal,dark][i%3])
    +line('M0 69h10M190 69h10',gold,4)+rect(0,118,200,6,dark)+'</svg>'
}

$('#sky').innerHTML='<b></b><svg viewBox="0 0 960 400" preserveAspectRatio="none">'+repeat(24,k=>{
  const y=30+k*93%171
  return rect(k*40,y,41,400,['#273052','#1b2747','#343957'][k%3])+repeat(30,n=>rect(k*40+6+n%3*11,y+12+Math.floor(n/3)*18,5,8,(k+n*5)%7<2?'#f5bd81':'#111b36'))
})+'</svg>'+repeat(54,i=>`<i style="left:${i*43%100}%;top:0;animation-delay:-${i*.871}s"></i>`)
+repeat(6,i=>`<em style="left:${[14,83,25,77,9,92][i]}%;top:${[32,21,59,67,74,48][i]}%;color:${[gold,'#ff929e','#83fadd'][i%3]};animation-delay:-${i*.5}s">${repeat(22,k=>`<span style="--r:${k*360/22}deg"></span>`)}</em>`)
const modal = $('dialog')
function visit(i){
  current=i
  $('#scene').innerHTML=room(i)
  $('#name').textContent=homes[i].slice(0,2).join(' · ')
  $('#story').textContent=homes[i][hour+2]
  $('#next').textContent='去 '+homes[(i+1)%6].slice(0,2).join(' · ')+' →'
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
$('#next').onclick=()=>visit((current+1)%6)
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
const windowsByFloor=[0,1,5,2,4,3].map(i=>{
  const b=document.createElement('button')
  b.className='room'
  b.setAttribute('aria-label',homes[i].slice(0,2).join(' '))
  b.onclick=()=>visit(i)
  $('#house').append(b)
  return {i,b}
})
function show(t){
  hour=t
  document.body.className=['','late','midnight'][t]
  $('#hint').textContent=['点亮着的窗，看看谁还没睡。','还有十分钟。找找金色的布星。','新年好！六扇窗，一起亮了。'][t]
  $('#caption').textContent=['12 月 31 日　·　六路车还没来','街角传来一声喇叭。','1 月 1 日　·　蓝巴士经过了家门口'][t]
  document.querySelectorAll('.times button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===clock[t]))
  windowsByFloor.forEach(({i,b})=>b.innerHTML=room(i)+'<span>'+homes[i][0]+'</span>')
  if(modal.open)visit(current)
}
document.querySelectorAll('.times').forEach(row=>clock.forEach((c,t)=>{
  const b=document.createElement('button')
  b.textContent=c
  b.onclick=()=>show(t)
  row.append(b)
}))
show(0)
