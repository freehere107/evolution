const size = 720;
const background = document.createElement("canvas");
background.width = background.height = size;
const sky = background.getContext("2d");
const gradient = sky.createLinearGradient(0, 0, 0, size);
gradient.addColorStop(0, "#1c3e50");
gradient.addColorStop(.6, "#719291");
gradient.addColorStop(1, "#1e4147");
sky.fillStyle = gradient;
sky.fillRect(0, 0, size, size);

function silhouette(points, color) {
  sky.fillStyle = color;
  sky.beginPath();
  points.forEach(([x,y], i) => i ? sky.lineTo(x,y) : sky.moveTo(x,y));
  sky.closePath();
  sky.fill();
}

for (let layer = 0; layer < 3; layer++) {
  const ridge = [[0,size]];
  for (let x = -5; x <= size + 5; x += 5) {
    const y = 312 + 56 * layer + 43 * Math.sin(x / 145 + layer * 2) + 18 * Math.cos(x / 69 + layer);
    ridge.push([x, y]);
  }
  ridge.push([size,size]);
  silhouette(ridge, ["#66858a","#4c7076","#335860"][layer]);
}

function house(x, y, w, h, lit) {
  sky.fillStyle = "#284851";
  sky.fillRect(x, y, w, h);
  silhouette([[x-10,y+4],[x+13,y-17],[x+w-14,y-18],[x+w+12,y+2]], "#1a3944");
  for (let k = 14; k + 12 < w; k += 28) {
    sky.fillStyle = lit ? "#e9bc79" : "#476972";
    sky.fillRect(x+k, y+14, 11, 16);
    sky.fillStyle = "#405358";
    sky.fillRect(x+k+5, y+14, 1, 16);
  }
}
house(32,455,116,67,true);
house(234,433,108,58,false);
house(407,475,132,62,true);
house(605,441,98,62,false);

silhouette([[0,499],[138,491],[286,506],[490,496],[720,507],[720,720],[0,720]],"#23424a");
for (let i = 0; i < 130; i++) {
  const x = (i * 137.3) % size;
  const y = 515 + (i * 47.2) % 204;
  const reflects = (x > 48 && x < 136) || (x > 427 && x < 527);
  sky.fillStyle = reflects ? "#d0b58054" : "#83a9b336";
  sky.fillRect(x, y, 4 + (i % 11) * 2, 1 + i % 2);
}
silhouette([[0,0],[720,0],[720,58],[594,75],[474,70],[355,58],[201,36],[0,18]],"#152c35");
for (let i = 0; i < 16; i++) {
  const x = 275 + i * 31;
  const y = 51 + Math.sin((x-270)/450*Math.PI)*20;
  sky.fillStyle = "#17333c";
  sky.beginPath(); sky.ellipse(x,y,15,7,.05,0,Math.PI*2); sky.fill();
}

export function paintScene(ctx, time, levels) {
  ctx.drawImage(background,0,0);
  const [rain, drops] = levels;
  ctx.strokeStyle = "#d8f2ed62";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < Math.round(rain * 180); i++) {
    const y = (i * 37.41 + time * (125 + (i % 9) * 8)) % size;
    const x = ((i * 119.75 - y * .12) % size + size) % size;
    ctx.moveTo(x,y); ctx.lineTo(x-2,y+12+i%9);
  }
  ctx.stroke();
  ctx.strokeStyle = "#e6dfb5aa";
  for (let i = 0; i < Math.round(drops * 14); i++) {
    const t = (time * .8 + i * .618) % 1;
    const x = (i * 217 + 53) % size;
    ctx.globalAlpha = 1-t;
    ctx.beginPath(); ctx.ellipse(x,535+(i*67)%145,2+t*24,1+t*4,0,0,Math.PI*2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
