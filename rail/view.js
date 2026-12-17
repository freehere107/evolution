const evergreen='#245442';
const ivory='#fff4d4';
const rust='#b9421e';
const ports=[[0,-50],[50,0],[0,50],[-50,0]];

function dot(c,x,y,r,color) {
  c.fillStyle=color;
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fill();
}

function tree(c,x,y,k) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  c.fillStyle='#745c37';
  c.fillRect(-2,-15,4,17);
  for(let i=0;i<3;i++) {
    c.fillStyle=['#2a624c','#407855','#689456'][i];
    c.beginPath();
    c.moveTo(-15+i*2,-8-i*10);
    c.lineTo(0,-33-i*10);
    c.lineTo(15-i*2,-8-i*10);
    c.fill();
  }
  c.restore();
}

function valley(c,index) {
  c.fillStyle=['#b4ce8e','#dec580','#bbd3cc'][index];
  c.fillRect(0,0,600,500);
  let seed=7456;
  function random() {
    seed=(seed*16807)%2147483647;
    return seed/2147483647;
  }
  for(let j=0;j<2400;j++) {
    dot(c,random()*600,random()*500,random()*1.3, j%2?'#3049361c':'#fffdd451');
  }
  for(let i=0;i<30;i++){
    const x=i%6*100,y=Math.floor(i/6)*100;
    for(let j=0;j<4;j++) tree(c,x+16+random()*68,y+41+j*14,.5+random()*.54);
  }
}

function position(a,b,t) {
  const [x,y]=ports[a], [u,v]=ports[b];
  const r=1-t;
  return [x*r*r+u*t*t,y*r*r+v*t*t,Math.atan2(v*t-y*r,u*t-x*r)];
}

function rail(c,[a,b]) {
  c.beginPath();
  c.moveTo(...ports[a]);
  c.quadraticCurveTo(0,0,...ports[b]);
  for(const [width,color] of [[36,'#c4b083'],[22,'#394a42'],[15,'#e3cb98']]) {
    c.lineWidth=width;
    c.strokeStyle=color;
    c.stroke();
  }
  for(let i=0;i<8;i++){
    const [x,y,angle]=position(a,b,(i+.5)/8);
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.fillStyle='#735a39';
    c.fillRect(-1.9,-14,3.8,28);
    c.restore();
  }
  for(const side of [-1,1]){
    c.beginPath();
    c.strokeStyle='#273c34';c.lineWidth=3.5;
    for(let k=0;k<=24;k++){
      const [x,y,angle]=position(a,b,k/24);
      c.lineTo(x-Math.sin(angle)*side*9,y+Math.cos(angle)*side*9);
    }
    c.stroke();
  }
}

function engine(c,x,y,angle) {
  c.save();
  c.translate(x,y);c.rotate(angle);
  c.fillStyle='#213d35';
  c.fillRect(-25,-15,49,30);
  c.fillStyle='#ce4825';
  c.fillRect(-23,-12,45,24);
  c.fillStyle=ivory;
  c.fillRect(-21,-10,11,20);
  c.fillStyle='#2a524b';
  c.fillRect(-19,-8,7,16);
  dot(c,11,0,8,'#263d39');
  dot(c,11,0,4,'#715b46');
  dot(c,22,0,3.5,'#fff5a8');
  c.restore();
}

let background;
export function drawMap(canvas, trip, track, wrong, train, index) {
  const c=canvas.getContext('2d');
  c.setTransform(2,0,0,2,0,0);
  if(background?.index!==index) {
    background=document.createElement('canvas');
    background.width=1200;background.height=1000;
    const landscape=background.getContext('2d');
    landscape.scale(2,2);valley(landscape,index);
    background.index=index;
  }
  c.drawImage(background,0,0,600,500);
  track.forEach((tile,i)=>{
    if(!tile) return;
    c.save();
    c.translate(i%6*100+50,Math.floor(i/6)*100+50);
    c.fillStyle=wrong===i?'#f9c69a':ivory;
    c.beginPath();
    c.roundRect(-49,-49,98,98,8);c.fill();
    rail(c,tile.ports);
    if(trip.stations.includes(i)){
      const [x,y]=position(...tile.ports,.5);
      dot(c,x,y,14,ivory);dot(c,x,y,11,rust);dot(c,x,y,4,ivory);
    }
    if(i===trip.path.at(-1) && i%6===5){
      c.fillStyle=evergreen;
      c.fillRect(24,-36,3,36);
      c.fillRect(26,-36,18,15);
      c.fillStyle=ivory;
      c.fillRect(26,-36,9,7);c.fillRect(35,-29,9,8);
    }
    if(wrong===i){
      c.strokeStyle=rust;c.lineWidth=5;c.strokeRect(-46,-46,92,92);
    }
    c.restore();
  });
  if (!trip.path.length) return;
  const start=trip.path[0];
  if (!train) engine(c,28,Math.floor(start/6)*100+50,0);
  else {
    const [x,y,angle]=position(train.entry,train.exit,train.t);
    engine(c,train.cell%6*100+50+x,Math.floor(train.cell/6)*100+50+y,angle);
  }
}

export function saveTicket(trips,records) {
  const card=document.createElement('canvas');
  card.width=1440;card.height=840;
  const c=card.getContext('2d');
  c.scale(2,2);
  c.fillStyle=ivory;c.fillRect(0,0,720,420);
  c.lineWidth=3;c.strokeStyle=evergreen;c.strokeRect(18,18,684,384);
  c.fillStyle=evergreen;c.fillRect(18,18,684,82);
  c.fillStyle=ivory;c.font='bold 36px serif';c.fillText('换轨　山谷铁路纪念票',46,71);
  engine(c,640,60,0);
  c.textAlign='center';
  trips.forEach((trip,i)=>{
    const x=151+i*209;
    c.strokeStyle=c.fillStyle=records[i]?rust:'#928d7b';
    c.beginPath();c.arc(x,222,82,0,Math.PI*2);c.stroke();
    c.beginPath();c.arc(x,222,76,0,Math.PI*2);c.stroke();
    c.font='bold 34px serif';c.fillText(trip.name,x,217);
    c.font='19px sans-serif';c.fillText(records[i]?'最佳 '+records[i]+' 次调整':'尚未到站',x,253,142);
  });
  c.fillStyle=evergreen;c.font='20px sans-serif';
  c.fillText('全程三线　·　已抵达 '+records.filter(Boolean).length+' 站',360,364);
  const link=document.createElement('a');
  link.download='换轨-山谷铁路纪念票.png';
  link.href=card.toDataURL();link.click();
}

export function saveLineTicket(trip, best) {
  const card = document.createElement('canvas');
  card.width = 1440;
  card.height = 840;
  const c = card.getContext('2d');
  c.scale(2, 2);
  c.fillStyle = ivory;
  c.fillRect(0, 0, 720, 420);
  c.strokeStyle = evergreen;
  c.lineWidth = 3;
  c.strokeRect(18, 18, 684, 384);
  c.fillStyle = evergreen;
  c.fillRect(18, 18, 684, 80);
  c.fillStyle = ivory;
  c.font = 'bold 34px serif';
  c.fillText(trip.name + '线', 44, 70, 515);
  engine(c, 637, 59, 0);
  const x = i => 68 + (i % 6) * 64;
  const y = i => 144 + Math.floor(i / 6) * 52;
  c.lineJoin = 'round';
  c.lineWidth = 9;
  c.beginPath();
  for (const i of trip.path) c.lineTo(x(i), y(i));
  c.stroke();
  for (const i of [trip.path[0], ...trip.stations, trip.path.at(-1)]) {
    dot(c, x(i), y(i), 12, rust);
    dot(c, x(i), y(i), 6, ivory);
  }
  c.textAlign = 'center';
  c.strokeStyle = c.fillStyle = rust;
  c.beginPath();
  c.arc(560, 225, 89, 0, Math.PI * 2);
  c.stroke();
  c.font = 'bold 30px serif';
  c.fillText('专线到站', 560, 221);
  c.font = '19px sans-serif';
  c.fillText('最佳 ' + best + ' 次调整', 560, 256, 140);
  c.fillStyle = evergreen;
  c.fillText('山谷铁路　·　经停 ' + trip.stations.length + ' 站', 560, 358);
  const link = document.createElement('a');
  link.download = '换轨-' + trip.name + '线纪念票.png';
  link.href = card.toDataURL();
  link.click();
}
