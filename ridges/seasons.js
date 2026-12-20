import {left, right, randomSource, render} from './scene.js';

const colors = [
  ['#f0baaf','#fff4d8','#c95048','#9caf8d','#678b6e','#355c4b'],
  ['#83bfc1','#ffefc6','#fff3b4','#619a89','#297368','#0e4447'],
  ['#eba24b','#ffebbc','#fff6c0','#ce7850','#9f4633','#5c3033'],
  ['#8fa9bf','#f4f5ed','#fff5d1','#92a6ae','#506d81','#233c55']
];

// Keep the weather fixed to the landscape as a panel opens into a full print.
function weather(ctx, season) {
  const random = randomSource(748 + season);
  const count = [215, 500, 160, 720][season];
  for (let i = 0; i < count; i++) {
    const x = left + random() * (right - left);
    const y = 34 + random() * 526;
    const size = 1 + random() * 2.8;
    ctx.beginPath();
    if (season === 1) {
      ctx.strokeStyle = '#d9f6ec65';
      ctx.lineWidth = .8;
      ctx.moveTo(x, y);
      ctx.lineTo(x - size, y + size * 4);
      ctx.stroke();
    } else if (season === 3) {
      ctx.fillStyle = '#ffffffe0';
      ctx.arc(x, y, size * .65, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = season === 0 ? '#ffd5d4e8' : (i % 2 ? '#eab448' : '#b84224');
      ctx.ellipse(x, y, size * 1.8, size * .67, random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function seasonalPrint(canvas, state, title, artist, choice) {
  const ctx = canvas.getContext('2d');
  const panel = document.createElement('canvas');
  panel.width = canvas.width;
  panel.height = canvas.height;
  const width = (right - left) / 4;
  const scenes = choice ? [choice - 1] : [0, 1, 2, 3];
  for (const season of scenes) {
    const position = left + season * width;
    const target = panel.getContext('2d');
    render(target, state, title, artist, colors[season], c => weather(c, season));
    const x = choice ? left + 14 : position + 14;
    target.fillStyle = '#fff7e7e8';
    target.fillRect(x, 48, 31, 39);
    target.font = '600 22px "Songti SC",serif';
    target.fillStyle = '#983c2f';
    target.fillText('春夏秋冬'[season], x + 4, 75);
    if (choice || season === 0) {
      ctx.drawImage(panel, 0, 0);
    } else {
      const start = 2 * position;
      ctx.drawImage(panel, start, 68, 2 * width, 1052, start, 68, 2 * width, 1052);
      ctx.fillStyle = '#fbf5e5';
      ctx.fillRect(start - 6, 68, 12, 1052);
    }
  }
}
