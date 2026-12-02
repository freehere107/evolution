const paper = "#f5efda";
const ink = "#233f45";
const vermilion = "#b94c39";

export function drawPostcard(canvas, { stations, roads, journey, stops, shift, cost, note }) {
  const c = canvas.getContext("2d");
  function label(text, x, y, size, color = ink, family = "sans-serif") {
    c.fillStyle = color;
    c.font = size + "px " + family;
    c.fillText(text, x, y);
  }
  function line(x1, y1, x2, y2, color, width) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  const points = stations.map(([, x, y]) => [62 + x * 6, 226 + y * 3.2]);
  c.fillStyle = paper;
  c.fillRect(0, 0, canvas.width, canvas.height);
  for (let x = -12; x < canvas.width; x += 52) {
    line(x, 12, x + 23, -6, vermilion, 11);
    line(x + 26, 12, x + 49, -6, ink, 11);
  }
  label("夜 郵", 52, 100, 57, ink, "serif");
  label("岛上邮路明信片", 53, 146, 22);
  label("本班行车印迹", 52, 226, 24, vermilion);
  line(52, 170, 1148, 170, ink, 2);
  for (const [from, to] of roads) {
    line(...points[from], ...points[to], "#c7c6b2", 3);
  }
  for (let i = 1; i < journey.length; i++) {
    line(...points[journey[i - 1]], ...points[journey[i]], vermilion, 7);
  }
  const visited = new Set(journey);
  stations.forEach(([name], i) => {
    const [x, y] = points[i];
    c.beginPath();
    c.arc(x, y, stops.includes(i) ? 10 : 7, 0, Math.PI * 2);
    c.fillStyle = visited.has(i) ? vermilion : "#88938c";
    c.fill();
    label(name, x - 18, y + 32, 20);
  });
  line(720, 205, 720, 542, "#aaa994", 2);
  label(shift, 760, 270, 46, ink, "serif");
  label("投递 " + stops.length + " 封   ·   行车 " + cost + " 格", 760, 323, 24);
  // The cancellation stamp belongs to this completed trip.
  c.save();
  c.translate(964, 441);
  c.rotate(-.12);
  c.strokeStyle = vermilion;
  c.lineWidth = 4;
  c.strokeRect(-114, -45, 228, 90);
  c.strokeRect(-106, -37, 212, 74);
  label("准 时 归 班", -86, 14, 32, vermilion, "serif");
  c.restore();
  const itinerary = journey.map(i => stations[i][0]).join(" · ");
  label(itinerary, 52, 565, 20);
  line(52, 593, 1148, 593, "#aaa994", 2);
  const message = note || "今晚的海风，寄给你。";
  c.font = "30px serif";
  let text = "";
  let baseline = 650;
  for (const ch of message) {
    if (c.measureText(text + ch).width > 1080) {
      label(text, 52, baseline, 30, ink, "serif");
      text = "";
      baseline += 42;
    }
    text += ch;
  }
  label(text, 52, baseline, 30, ink, "serif");
  label("夜邮  /  岛上邮局", 926, 727, 19, vermilion);
}
