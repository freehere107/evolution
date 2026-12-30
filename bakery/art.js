// The workbench is painted once. Only the dough and particles move on each tap.
const tau=Math.PI*2;
let c;
const fill=(ink,x,y,w,h,r=0)=>{
  c.fillStyle=ink;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
};
function oval(ink,x,y,w,h=w,a=0){
  c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill();
}
function path(d,ink,line,width=3){
  const p=new Path2D(d);
  if(ink){c.fillStyle=ink;c.fill(p)}
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
}
function at(x,y,scale,angle,draw){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);draw();c.restore();
}
function gradient(top,bottom,...inks){
  const g=c.createLinearGradient(0,top,0,bottom);
  inks.forEach((ink,i)=>g.addColorStop(i/(inks.length-1),ink));return g;
}
let seed;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function crumbs(n,w,h){
  for(let i=0;i<n;i++){
    const a=random()*tau,r=Math.sqrt(random());
    oval(i%3?'#fffada88':'#94471b33',Math.sin(a)*w*r,Math.cos(a)*h*r,1+random()*2,1,random()*tau);
  }
}
function face(){
  for(const x of [-1,1]){
    oval('#ef896788',x*52,17,13,7);
    oval('#512c20',x*32,5,5,8);oval('#fff9db',x*32-1,2,1.8);
  }
  path('M-11 14 Q0 26 11 14',null,'#582b19',4);
}
function loaf(kind,heat=1,smile=false){
  seed=21;
  const palette=heat<.3?['#fffbdc','#ffe7aa','#e3a460']:heat<.6?
    ['#fff2af','#ffc06a','#c16a2f']:heat<=.86?
    ['#ffdb76','#f0912d','#9f3b18']:['#da893c','#97411d','#4a261a'];
  const glaze=gradient(-74,65,...palette),edge='#713219';
  if(kind===0){
    path('M-126 22 C-142 -121 131 -114 126 19 Q125 71 0 72 Q-115 71 -126 22Z',glaze,edge,4);
    path('M-119 25 Q-70 82 121 23 Q109 65 0 66 Q-105 64 -119 25','#8f301221');
    for(const x of [-57,0,57])at(x,-46+Math.abs(x)*.23,1,-.44,()=>{
      path('M0 -23Q-28 0 0 43Q23 2 0 -23','#bd531f66');
      path('M0 -22Q-21 -1 1 33Q12 2 0 -22','#fff0ac');
    });
  }else if(kind===1){
    path('M-175 9 C-186 -64 158 -87 175 -15 C197 59 -175 95 -175 9Z',glaze,edge,4);
    for(const x of [-117,-43,31,105])at(x,-x*.07-12,.82,.52,()=>{
      path('M0 -39Q-32 -6 0 52Q28 5 0 -39','#ab461c88');
      path('M0 -39Q-23 -1 0 45Q13 -7 0 -39','#ffe99b');
    });
    path('M-155 22Q-80 59 134 16',null,'#fff0b55e',6);
  }else{
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      path('M-57 21 Q-127 63 -154 0 Q-144 77 -69 63Z',gradient(0,70,...palette),edge,4);
      path('M-43 -31 Q-116 -61 -130 31 Q-128 57 -87 65 L-38 30Z',gradient(-42,60,...palette),edge,4);
      path('M-22 -50 Q-85 -88 -102 4 Q-81 60 -32 50 L-11 27Z',gradient(-60,51,...palette),edge,4);
      path('M-100 -4 Q-83 29 -59 29 M-127 27 Q-117 47 -98 48',null,'#ffdf8b',6);
      c.restore();
    }
    path('M-68 -48 Q-57 -81 0 -78 Q64 -77 68 -48 Q52 24 0 51 Q-51 22 -68 -48Z',glaze,edge,4);
    path('M-53 -42Q-9 -75 51 -46',null,'#ffeba489',8);
  }
  crumbs(62,kind===1?142:84,36);
  if(smile)face();
}
function dough(n,t){
  const squash=Math.sin(t*Math.PI)*Math.exp(-t*.45);
  c.save();c.translate(0,74);c.scale(1+.23*squash,1-.35*squash);c.translate(0,-74);
  const skin=c.createRadialGradient(-42,-44,9,-2,-10,143);
  skin.addColorStop(0,'#fffef0');skin.addColorStop(.64,'#ffe4ac');skin.addColorStop(.84,'#edb268');skin.addColorStop(1,'#ce7638');
  path('M-126 0C-112 -96 -28 -102 40 -86 Q117 -73 131 4 C149 85 18 84 -56 74 Q-143 67 -126 0',skin,'#994d24',4);
  path('M-96 -29 Q-76 -66 -26 -69',null,'#fffef0bf',11);
  path('M-102 31 Q-76 59 -35 53 M61 54 Q92 50 103 30',null,'#da934956',5);
  for(let i=0;i<n;i++)oval('#cd824749',i*38-38,-40,12,7,-.3);
  face();c.restore();
}
function room(){
  seed=32;
  fill('#8caa9c',0,0,760,500);
  for(let i=0;i<6;i++)for(let j=0;j<10;j++)fill(gradient(i*48,i*48+44,'#f7ebc4','#dfd9af'),j*86-(i%2)*43,i*48,83,46,5);
  fill('#87451f',-14,-40,250,258,15);fill('#ffe5a1',-12,-36,240,247,12);
  fill(gradient(0,208,'#69bbcb','#fff1ae'),0,0,218,202);
  oval('#fffbd0',151,69,31);
  for(let i=0;i<4;i++){
    const x=i*60+8,y=133+random()*42;
    at(x,y,1,0,()=>{
      fill('#f8da9f',-27,0,56,65);
      path('M-36 4L-2 -32L34 4Z','#bb5938');
      for(const a of [-18,4])fill('#406b67',a,13,12,20);
    });
  }
  fill('#fff3cf',84,0,10,210);fill('#fff3cf',0,88,220,10);
  for(let i=0;i<6;i++)fill(i%2?'#cf4a27':'#fff7cc',i*37,-13,37,47,16);
  fill('#834524',0,201,247,19,6);fill('#de9455',0,199,247,8,4);
  for(let i=0;i<11;i++)oval(i%2?'#487651':'#789443',35+random()*65,140+random()*42,10,36,random()*2-1);
  fill('#ac4a2e',33,173,71,28,7);fill('#db7741',28,165,80,14,4);
  fill('#793c21',268,-15,260,205,14);fill('#b36939',278,0,240,174);
  fill('#56351f',287,0,222,151);
  for(let i=0;i<3;i++)at(323+i*73,145,1,0,()=>{
    fill('#f9f5cf8a',-28,-98,56,98,13);fill(['#fff2ce','#b85231','#d7973a'][i],-25,-79+i*10,50,76-i*10,10);
    fill('#e99851',-28,-104,56,16,5);fill('#fff4cf',-19,-51,38,25,3);
    fill('#fffa',-20,-80,5,15,2);
  });
  fill('#e39854',259,150,277,14,4);
  for(let i=0;i<4;i++)at(600+31*i,159,.61,-1.96+i*.29,()=>loaf(1,.68));
  fill(gradient(136,254,'#ffcc70','#b56830'),547,136,221,122,23);
  for(let y=145;y<250;y+=18)fill('#8e451e77',546,y,218,6,3);
  for(let x=556;x<760;x+=22)fill('#ffe19785',x,141,7,106,3);
  fill(gradient(220,500,'#aa582c','#efab62','#e19956'),0,220,760,280);
  for(let i=0;i<4;i++)fill('#7d381665',0,237+78*i,760,4);
  for(let i=0;i<125;i++)fill('#78351026',random()*760,random()*270+228,random()*115,2,1);
  at(380,368,1,0,()=>{
    fill('#8a4526',-266,-97,532,230,36);fill('#f8cc8d',-266,-110,532,228,34);
    fill('#ebae6e',-257,-102,514,212,29);
    for(let i=0;i<190;i++)oval('#fffad977',random()*386-193,random()*144-55,random()*4,2);
  });
  at(55,337,.78,-.32,()=>{oval('#6d341b44',4,20,134,134);oval('#d5ebda',0,0,137,127);oval('#72a196',0,0,126,116);oval('#fcf9da',0,0,118,108);loaf(2)});
  at(705,360,.85,1.22,()=>{
    fill('#773921',-181,-19,362,38,14);fill(gradient(-45,45,'#ba6833','#ffe193','#bc622c'),-108,-45,216,90,14);
  });
  at(592,271,.57,.17,()=>loaf(0,.75));
  fill('#ffda7912',0,0,760,500);
}
function oven(){
  fill(gradient(0,500,'#803522','#dd612c','#812717'),0,0,760,500);
  fill('#451b1a',27,20,706,466,52);
  fill(gradient(39,460,'#35181b','#b84e1e','#672623'),46,39,668,420,40);
  for(const y of [79,97,116,138])fill('#ffaf39',89,y,582,8,4);
  for(let i=0;i<15;i++)fill('#47212377',90+i*42,326,13,103,4);
  fill('#edb373',46,424,668,10);
  fill('#381c17',112,310,536,72,22);fill('#bb7252',112,308,536,48,20);
}
function paint(canvas,draw){
  c=canvas.getContext('2d');const scale=canvas.width/760;
  c.setTransform(scale,0,0,scale,0,0);c.lineJoin=c.lineCap='round';draw();
}
export function studio(canvas,icons){
  const back=document.createElement('canvas');
  back.width=canvas.width;back.height=canvas.height;
  paint(back,room);
  icons.forEach((icon,i)=>paint(icon,()=>at(380,222,2,0,()=>loaf(i,.73))));
  return function scene({stage,kind,hits,heat},age,idle){
    paint(canvas,()=>{
      const baking=stage==='oven';
      if(baking)oven();else c.drawImage(back,0,0,760,500);
      const y=baking?252:354;
      at(380,y,1,0,()=>{
        oval('#6a240c36',0,72,177,27);oval('#61280944',0,72,141,19);
        if(stage==='knead'){
          at(0,Math.sin(idle)*4,1,0,()=>dough(hits,Math.min(1,age/330)));
        }else{
          const pop=stage==='ready'?Math.sin(Math.min(age/370,1)*Math.PI):0;
          const scale=baking ? .72+Math.min(.48,heat*.7) : 1.14;
          c.scale(1+pop*.12,1-pop*.22);
          at(0,76*(1-scale),scale,0,()=>loaf(kind,stage==='ready'?0:heat));
        }
        if(stage==='knead'||stage==='ready'){
          if(age<510)for(let i=0;i<28;i++){
            const t=age/510;
            c.globalAlpha=1-t;
            oval('#fffee8',(i%2?1:-1)*(101+t*(88+i%6*16)),28-t*(153+i%7*36)+203*t*t,4+i%6);
          }
        }else{
          if(stage==='done'||stage==='sold'){
            for(let i=-1;i<=1;i++){
              at(i*55,-104+Math.sin(idle+i)*7,1,0,()=>path('M0 0C-32 -27 30 -36 0 -61',null,'#fffce4b0',8));
            }
          }
        }
      });
      if(baking)fill('#ff9d231f',46,39,668,420,40);
      if(stage==='knead'){
        at(504,273+Math.sin(idle)*7,1,.53,()=>{
          path('M0 -35L0 2M-15 -14L0 2L15 -14',null,'#84361b',17);
          path('M0 -35L0 2M-15 -14L0 2L15 -14',null,'#fff8c1',9);
        });
      }
    });
  };
}
