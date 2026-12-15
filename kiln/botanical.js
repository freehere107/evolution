import { center, paint, top } from "./pottery.js";

export const plants = ["山茶", "白菊", "银叶"];

function oval(ctx, x, y, rx, ry, angle, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
  ctx.fill();
}

function leaf(ctx, x, y, angle, length, color, broad) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const width = length * (broad ? .5 : .29);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * .25, -width, length * .83, -width, length, -3);
  ctx.bezierCurveTo(length * .85, width, length * .27, width * .79, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * .5, -3, length * .89, -3);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = "#eeeaca88";
  ctx.stroke();
  ctx.restore();
}

function flower(ctx, type, size) {
  const camellia = type === 0;
  const reds = ["#a63824", "#bf452e", "#d44f36", "#df6641", "#e27654"];
  const whites = ["#d2bf9e", "#e5d8ba", "#fcf5dd", "#fffbee", "#fff4d6"];
  ctx.save();
  ctx.scale(size, size * .92);
  for (let row = 0; row < 3; row++) {
    const count = camellia ? 7 - row : 20 - row * 3;
    const length = (camellia ? 65 : 48) - row * 11;
    for (let n = 0; n < count; n++) {
      ctx.rotate(2 * Math.PI / count);
      const color = (camellia ? reds : whites)[(n + row) % 3 + row];
      const width = (camellia ? 26 : 7) - row * 1.1;
      const distance = length + Math.cos(n * 11) * 4;
      const gradient = ctx.createLinearGradient(0, 0, 0, -distance);
      gradient.addColorStop(0, camellia ? "#7c281b" : "#c6a669");
      gradient.addColorStop(1, color);
      oval(ctx, 0, -distance * .55, width, distance * .52, .14, gradient);
      ctx.strokeStyle = "#fffbd630";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.rotate(.41);
  }
  oval(ctx, 0, 0, 14, 14, 0, "#9a5721");
  for (let i = 0; i < 56; i++) {
    const r = 2 * Math.sqrt(i);
    oval(ctx, Math.cos(2.4*i) * r, Math.sin(2.4*i) * r, 2.4, 2.7, 0, i % 3 ? "#efb840" : "#ffda69");
  }
  ctx.restore();
}

function branch(ctx, [type, x, y], origin, index) {
  const direction = x < center ? -1 : 1;
  const bend = direction * (22 + index % 3 * 15);
  const start = 520 + top + 4;
  const point = t => [origin + (x - origin) * t + 2 * bend * (1-t) * t, start + (y - start) * t];
  const silver = type === 2;
  const colors = silver ? ["#567462", "#80927b", "#496757", "#729583"] :
    ["#364a31", "#536332", "#43572e", "#6c7744"];
  ctx.strokeStyle = silver ? "#69553d" : "#46522d";
  ctx.lineWidth = silver ? 3 : 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(origin, start);
  ctx.quadraticCurveTo((x + origin) / 2 + bend, (y + start) / 2, x, y);
  ctx.stroke();
  const pairs = Math.max(1, Math.floor((start - y) / (silver ? 65 : 125)));
  for (let n = 0; n < pairs; n++) {
    const t = (n + .8) / (pairs + .69);
    for (const side of [-1, 1]) {
      const [px, py] = point(t + side * .02);
      const length = Math.min(silver ? 59 : 80, (start - y) * .26) * (1.2 - .49 * t);
      const angle = -Math.PI / 2 + side * (1.02 + .16 * Math.sin(n * 3 + index)) + direction * .2;
      leaf(ctx, px, py, angle, length, colors[(n + side + 1 + index) % 4], silver);
    }
  }
  if (silver) {
    leaf(ctx, x, y, -1.57 + direction * .47, 47, "#6c8873", true);
  } else {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(x / 230 + index);
    flower(ctx, type, .94 + .06 * Math.sin(index));
    ctx.restore();
  }
}

export function swatch(canvas, type) {
  const ctx = canvas.getContext("2d");
  ctx.translate(80, 77);
  if (type === 2) {
    leaf(ctx, -24, 40, -1.81, 73, "#426753", true);
    leaf(ctx, -15, 23, -.82, 84, "#7c9a87", true);
  } else flower(ctx, type, 1);
}

// Cache the fired pot so dragging stems only repaints the botanical illustration.
export function scene(vase) {
  const pot = document.createElement("canvas");
  pot.width = 840;
  pot.height = 920;
  paint(pot, { ...vase, fired: true });
  const wall = document.createElement("canvas");
  wall.width = 840;
  wall.height = 1440;
  const ctx = wall.getContext("2d");
  ctx.drawImage(pot, 0, 520);
  // Continue the same paper at the join, with diffuse daylight near the top.
  const texture = ctx.getImageData(0, 520, 840, 40);
  for (let i = 0; i < 520; i += 40) ctx.putImageData(texture, 0, i);
  const sunlight = ctx.createLinearGradient(0, 0, 0, 520);
  sunlight.addColorStop(0, "#fdf4df73");
  sunlight.addColorStop(1, "#fdf4df00");
  ctx.fillStyle = sunlight;
  ctx.fillRect(0, 0, 840, 520);
  return function draw(canvas) {
    const context = canvas.getContext("2d");
    context.drawImage(wall, 0, 0);
    vase.stems.forEach((stem, i) => {
      const origin = center + (stem[1] - center) / 336 * (vase.radii[0] - 14) * .75;
      branch(context, stem, origin, i);
    });
  };
}

export function portrait(canvas, title, artist, caption) {
  const image = document.createElement("canvas");
  image.width = canvas.width * 2;
  image.height = 3200;
  const ctx = image.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "#f6f1e6";
  ctx.fillRect(0, 0, 840, 1600);
  ctx.drawImage(canvas, 0, 0);
  ctx.fillStyle = "#32291d";
  ctx.font = "600 44px serif";
  ctx.fillText(title || "无题", 40, 1511, 750);
  ctx.font = "25px sans-serif";
  ctx.fillStyle = "#73513a";
  ctx.fillText(artist || "佚名", 40, 1563, 340);
  ctx.textAlign = "right";
  ctx.fillText(caption, 800, 1563, 390);
  return image;
}
