export const glazes = [
  { name: "青瓷", tone: "#7faea1" },
  { name: "柿红", tone: "#bb5839" },
  { name: "霁蓝", tone: "#345d85" },
  { name: "象牙", tone: "#e4ce9f" }
];

export const shapes = [
  { name: "梅瓶", radii: [83, 73, 189, 236, 214, 152, 126] },
  { name: "圆罐", radii: [152, 145, 220, 260, 259, 213, 138] },
  { name: "长颈瓶", radii: [93, 67, 66, 96, 202, 210, 117] }
];

export const top = 116;
export const height = 634;
export const center = 420;
const tilt = .16;
const canvasWidth = 840;
const canvasHeight = 920;
const pigments = { ivory: [250, 232, 191], iron: [81, 49, 36] };

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paper() {
  const sheet = document.createElement("canvas");
  sheet.width = canvasWidth;
  sheet.height = canvasHeight;
  const ctx = sheet.getContext("2d");
  const wall = ctx.createLinearGradient(0, 0, 680, 750);
  wall.addColorStop(0, "#f3eada");
  wall.addColorStop(.62, "#e3d5bd");
  wall.addColorStop(1, "#cbb79a");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  const desk = ctx.createLinearGradient(0, 652, 0, 920);
  desk.addColorStop(0, "#c1a888");
  desk.addColorStop(1, "#e1c9a7");
  ctx.fillStyle = desk;
  ctx.fillRect(0, 652, 840, 268);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, "#482c19b3");
  shadow.addColorStop(1, "#482c1900");
  ctx.save();
  ctx.translate(506, 809);
  ctx.scale(330, 70);
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  const rim = ctx.createLinearGradient(87, 0, 753, 0);
  rim.addColorStop(0, "#987658");
  rim.addColorStop(.23, "#c9ad89");
  rim.addColorStop(.77, "#795e47");
  rim.addColorStop(1, "#5f4432");
  ellipse(ctx, center, 781, 332, 67, rim);
  ctx.fillStyle = rim;
  ctx.fillRect(88, 753, 664, 28);
  ellipse(ctx, center, 753, 332, 67, "#e5ceb0");
  for (let x = 325; x > 40; x -= 11) {
    ellipse(ctx, center, 753, x, x * .2, "#b8987626");
    ellipse(ctx, center, 753, x - 2, (x - 2) * .2, "#f6e4c928");
  }
  const pixels = ctx.getImageData(0, 0, sheet.width, sheet.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (Math.random() - .5) * 11;
    for (let c = 0; c < 3; c++) pixels.data[i + c] += grain;
  }
  ctx.putImageData(pixels, 0, 0);
  return sheet;
}
const backdrop = paper();

// Smooth the meridian while keeping every control point on the vessel's silhouette.
function radiusAt(radii, fraction) {
  const index = Math.min(radii.length - 2, Math.floor(fraction * (radii.length - 1)));
  const t = fraction * (radii.length - 1) - index;
  const a = radii[index], b = radii[index + 1];
  const m = (b - (radii[index - 1] ?? a)) / 2;
  const n = ((radii[index + 2] ?? b) - a) / 2;
  return a + t * (m + t * (3 * (b-a) - 2*m - n + t * (2 * (a-b) + m + n)));
}

export function bandPosition(radii, x, y) {
  let fraction = Math.max(0, Math.min(1, (y - top) / height));
  const dx = x - center;
  for (let i = 0; i < 5; i++) {
    const radius = radiusAt(radii, fraction);
    if (Math.abs(dx) > radius + 4) return null;
    fraction = (y - top - tilt * Math.sqrt(Math.max(0, radius * radius - dx * dx))) / height;
    if (fraction < 0 || fraction > 1) return null;
  }
  return fraction;
}

const noise = Float32Array.from({length: canvasWidth * canvasHeight}, () => Math.random() - .5);
const surface = document.createElement("canvas");
surface.width = canvasWidth;
surface.height = canvasHeight;
const clay = surface.getContext("2d");
const pixels = clay.createImageData(canvasWidth, canvasHeight);
const channels = pixels.data;
const rgba = new Uint32Array(channels.buffer);

function renderBody({ radii, glaze, bands, fired }) {
  const color = glazes[glaze].tone.match(/[a-f0-9]{2}/gi).map(h => parseInt(h, 16));
  channels.fill(0);
  const rows = Array.from({ length: height + 1 }, (_, y) => radiusAt(radii, y / height));
  const previousY = new Int16Array(canvasWidth);
  // Project horizontal rings of a surface of revolution toward the viewer.
  for (let y = 0; y <= height; y++) {
    const r = rows[y];
    const slope = (rows[Math.min(height, y+1)] - rows[Math.max(0, y-1)]) / 2;
    const normal = 1 / Math.hypot(1, slope);
    const band = bands.findLast(mark => Math.abs(mark.at * height - y) < mark.width);
    const pigment = band ? pigments[band.ink] : color;
    const grain = .014 * Math.sin(y * .52) + .009 * Math.sin(y * 2.4);
    for (let dx = -Math.floor(r); dx <= r; dx++) {
      const side = dx / r;
      const front = Math.sqrt(1 - side * side);
      const depth = r * front;
      const light = normal * (.76 * front - .44 * side + .46 * slope);
      const glazeCloud = Math.sin(dx * .035 + y * .016) * Math.sin(y * .047) * .027;
      const shade = .49 + .66 * Math.max(0, light) + grain + glazeCloud;
      const shine = Math.exp(-58 * (side + .39) ** 2 - 3 * (slope - .26) ** 2);
      const bounce = Math.exp(-140 * (side - .86) ** 2);
      const reflection = (fired ? 79 : 39) * shine + 19 * bounce;
      const screenY = Math.round(top + y + tilt * depth);
      const index = screenY * canvasWidth + center + dx;
      const fleck = noise[index] < -.497 ? -42 : noise[index] * 15;
      const foot = y > height - 11;
      const base = foot ? [177, 126, 85] : pigment;
      const thickness = y < 7 ? .82 : 1;
      const i = index * 4;
      for (let c = 0; c < 3; c++) {
        channels[i+c] = base[c] * shade * thickness + reflection + fleck;
      }
      channels[i+3] = 255;
      // Join projected rows only where this meridian was present in the previous ring.
      const x = center + dx;
      if (y && Math.abs(dx) <= rows[y - 1]) {
        for (let row = screenY - 1; row > previousY[x]; row--) {
          rgba[row * canvasWidth + x] = rgba[index];
        }
      }
      previousY[x] = screenY;
    }
  }
  clay.putImageData(pixels, 0, 0);
}

export function paint(canvas, state) {
  const ctx = canvas.getContext("2d");
  const radius = state.radii[0], foot = state.radii.at(-1);
  ctx.drawImage(backdrop, 0, 0);
  for (let i = 17; i >= 0; i--) ellipse(ctx, center + i * 3, 753, foot + 3*i, foot * tilt + .7*i, "#31190413");
  renderBody(state);
  ctx.drawImage(surface, 0, 0);
  const lip = glazes[state.glaze].tone;
  ellipse(ctx, center, top, radius, radius * tilt, lip);
  ellipse(ctx, center, top - 2, radius - 2, radius * tilt - 1, "#ffeed472");
  const inside = ctx.createLinearGradient(0, top - radius * tilt, 0, top + radius * tilt);
  inside.addColorStop(0, lip);
  inside.addColorStop(.83, "#221b15");
  ellipse(ctx, center, top, radius - 9, (radius - 9) * tilt, inside);
}

export function postcard(canvas, title, artist, caption) {
  const print = document.createElement("canvas");
  print.width = 1680;
  print.height = 2220;
  const ctx = print.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "#f6f1e6";
  ctx.fillRect(0, 0, 840, 1110);
  ctx.drawImage(canvas, 0, 0);
  ctx.fillStyle = "#352b20";
  ctx.font = '600 46px "Songti SC", serif';
  ctx.fillText(title, 47, 1003, 741);
  ctx.font = '25px "PingFang SC", sans-serif';
  ctx.fillStyle = "#785039";
  ctx.fillText(artist, 48, 1062, 318);
  ctx.textAlign = "right";
  ctx.fillText(caption, 792, 1062, 380);
  return print;
}
