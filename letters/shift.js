const $=id=>document.getElementById(id);
const times=['22:40','00:15','01:50','04:30','06:00'];
const key='evolution.letters.v1';
let path=[];
try{
  const saved=localStorage.getItem(key);
  if(saved&&/^[01]{1,4}$/.test(saved))path=[...saved].map(Number);
}catch{}

// Rebuild each letter from just the decisions that precede it.
function letter([archive,play,meet,give]){
  if(archive===undefined)return {
    source:'两张认领条　/　同一班船',
    text:[
      '我是林岚。红标磁带是我弟昨晚从我家拿走的。A 面是妈妈报站的声音。她生前最烦听见自己的录音。请包好，别放给人听。',
      '我是林川。那盘带子是我录的。妈答应过，渡口关门那天，借她的嗓子再送一趟船。你们问问老站长。'
    ],
    clue:'透明盒里夹着一张对折的客票。红标朝外的是 B 面，标签上有两道斜杠。A 面只写了一个“岚”。',
    actions:['先给林岚回条，问客票的来历','照林川说的，查旧站长的交班簿']
  };
  const book=archive===1;
  if(play===undefined)return {
    source:book?'档案室　/　交班簿第 72 页':'林岚　/　从南岸捎来的便条',
    text:book?[
      '六月七日。小川抱一台双卡机来，说学校要录家乡的声音。借他话筒一只。林师傅念了五遍“北汀到了”，最后一遍才肯笑。',
      '页边一行铅笔字，笔迹比正文细得多。“他答应把我的咳嗽剪了。将来要放，就放剪过的。”'
    ]:[
      '票是我十六岁那年去城里考学的。妈妈值班，没出来送我。我下船后把票寄给她留作纪念。她不识谱，倒会在磁带上划记号，两道杠就是“从这里听”。',
      '这盒带子我收了二十八年。小川只听过开头，就认定整卷都是他的作业。'
    ],
    clue:book?'旧簿封底贴着一截褐色磁带，旁边是林川的名字。客票背面印的日期也恰好是六月七日。':'票背面有两行字，贴着折缝才看得清。“岚，靠窗坐。晕了看远处。”',
    actions:['将 B 面倒到两道斜杠处，戴耳机听一小段','把磁带封好，只查盒里的东西']
  };
  const heard=play===0;
  if(meet===undefined)return {
    source:heard?'耳机里　/　B 面 00′17″':'柜台记录　/　纸衬背面',
    text:heard?[
      '一阵椅子腿刮地的声音。一个女人压低嗓门。“岚，上回你问，船开了我怎么没招手。妈在广播室，玻璃反光，你瞧不见。”',
      '“小川，别把这段交给老师。”咔哒。录音断在下一声汽笛前。你摘下耳机，窗上正映出自己的手。'
    ]:[
      '你抽出纸衬，掉出一张照相馆的取件单。背面画着广播室的窗，窗里一个人举着手，窗外有个扎辫子的姑娘。',
      '画下两种笔迹。粗的写着“我没看见你”，细的接了一句“我一直挥到你过桥”。'
    ],
    clue:book?'站长回了电话。“交作业用的是蓝标副本。红标那盘，我们从没在站里放过。”':'林岚又递来一张纸。“我弟天亮就要离开北汀。他还不知道，我也买了这趟船票。”',
    actions:['把两人的回条送到同一张候船长椅','分别递回信封，不透露对方的去向']
  };
  const together=meet===0;
  if(give===undefined)return {
    source:together?'候船室　/　合写的领物单':'夜班信槽　/　两只信封',
    text:together?[
      '他们坐在长椅两头。林川先挪过去，把围巾铺在两人之间漏风的木缝上。'+(book?'“蓝标那盘早就坏了，”他说，“我舍不得跟你讲。”':'“姐，你也坐头班船？”他把姐姐的箱子拖到自己脚边。'),
      heard?'林岚说，广播室里那扇窗，她一直想进去看一眼。林川把领物单翻过来，在背面画了条去楼上的路。':'两人对着取件单辨了半天，认出这是小川小时候给姐姐画的连环画。姐弟都说，先别拆封。'
    ]:[
      '林岚写道，“我在东门等。'+(book?'妈一紧张就咳，咳完一定笑。别让他们把那一声剪掉。':'弟弟走得急，别让他为了等我误船。')+'”',
      '林川写道，“我在西门。'+(heard?'我想起来了，B 面有一段留给我姐的话。我没把它交上去。':'我想带走那盒带子，路上自己听。广播的事，算了。')+'”'
    ],
    clue:'清点桌面时，你摸到盒底的凸字。“林川 赠 林岚”。两人都已签字，同意由值班员决定交给谁保管。广播室的钥匙还挂在你手边。',
    actions:['按赠言，把磁带交给林岚','让录音的人林川带走磁带']
  };
  const sister=give===0;
  return {
    source:'北汀渡口　/　末次交班',
    title:together?(sister?'玻璃的另一面':'两个人的报站声'):(sister?'东门的长信':'留在西岸的声音'),
    text:[
      together?(sister?
        '林岚签收了带子，借你的钥匙上了楼。弟弟站在码头上。她试着举起手，楼下那个人立刻摘了帽子，用力朝她挥。':
        '林川收下磁带，却没把它接进广播。他拉着姐姐凑到话筒前，一人念了半句。“北汀的旅客——”“请带齐随身物品。”两声笑全送到了江面上。'):
        (sister?'林岚在东门领走磁带。林川独自上了船。她没赶上检票，在柜台借了纸，开始给弟弟写一封很长的信。':
        '林川在西门签字，坐到开船也没动。姐姐的船已开到江心。他把录音机抱在膝上，第一次从头到尾听完了 B 面。'),
      heard?(sister?'你把耳机停下的位置写在纸上递给她。她读了两遍那个秒数，折好塞进票夹。':'林川抄下你记的秒数，在盒上补了一行小字。“只给姐姐听。”'):
        (sister?'林岚把那张小画夹回盒里。纸封完好。她说，等找着旧机器，要亲手拆。':'林川拆下纸封，留下那幅画，请你交给姐姐。'),
      book?'锁门前，你在那本交班簿上填了最后一行。“北汀的声音，已经带走。”':'那张对折的旧船票留在了柜台上。你把它压进站牌背面，让靠窗的座位永远有人。'
    ],
    clue:'017 号已签收　·　'+(sister?'林岚':'林川')+'　/　'+(together?'共同核验':'分开核验')+'　/　'+(heard?'试听 B 面':'原封交付')
  };
}

function button(label,fn){
  const b=document.createElement('button');
  b.textContent=label;b.onclick=fn;
  return b;
}
function commit(next){
  path=next;
  try{localStorage.setItem(key,path.join(''));$('storage').textContent='已在本机续存 · 点时间回看'}
  catch{$('storage').textContent='仅本页保留 · 点时间回看'}
  show(path.length);
}
function show(i,focus=true){
  const page=letter(path.slice(0,i)),old=i<path.length;
  const article=document.querySelector('article');
  document.querySelector('time').textContent=times[i];
  document.body.classList.toggle('dawn',!!page.title);
  $('history').replaceChildren(...times.map((time,j)=>{
    const b=button(time,()=>show(j));
    b.disabled=j>path.length;
    b.setAttribute('aria-current',i===j?'step':'false');
    return b;
  }));
  $('stamp').textContent=old?'存档':page.title?'已签收':'待回复';
  $('source').textContent=page.source;
  $('letter').replaceChildren();
  if(page.title){
    const title=document.createElement('h2');
    title.id='ending';title.textContent=page.title;$('letter').append(title);
  }
  for(const text of page.text){
    const p=document.createElement('p');p.textContent=text;$('letter').append(p);
  }
  $('evidence').open=false;
  $('clue').textContent=page.clue;
  $('choices').replaceChildren();
  $('review').hidden=!old;
  $('restart').hidden=!page.title;
  if(old){
    const p=document.createElement('p');p.className='signed';
    p.textContent='当时的决定　'+page.actions[path[i]];$('letter').append(p);
    $('revise').onclick=()=>commit(path.slice(0,i));
  }else if(page.actions){
    page.actions.forEach((label,k)=>$('choices').append(button(label,()=>commit([...path,k]))));
  }
  if(focus){
    article.focus({preventScroll:true});
    $('history').scrollIntoView({block:'nearest'});
  }
}
$('resume').onclick=()=>show(path.length);
$('restart').onclick=()=>commit([]);
$('storage').textContent=path.length?'已续读 · 点时间回看':'选择后自动续存 · 可回看改写';
show(path.length,false);
