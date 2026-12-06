const desk = document.querySelector("#desk");
const lamp = document.querySelector("#lamp");
const make = document.querySelector("#make");
const greeting = document.querySelector("#greeting");
const colors = document.querySelectorAll("[data-ink]");
const pattern = document.querySelector("#pattern");
const ctx = pattern.getContext("2d");
const stamp = document.createElement("canvas");
stamp.width = stamp.height = 520;
const ink = stamp.getContext("2d");
let color = colors[0].dataset.ink;

// Ten pixels per millimetre, including the 12 mm glue tab.
const panelWidth = 640;
const height = pattern.height;
function drawPattern() {
  ink.clearRect(0, 0, stamp.width, stamp.height);
  ink.drawImage(document.querySelector("#print"), 0, 0, stamp.width, stamp.height);
  ink.globalCompositeOperation = "source-in";
  ink.fillStyle = color;
  ink.fillRect(0, 0, stamp.width, stamp.height);
  ink.globalCompositeOperation = "source-over";

  ctx.fillStyle = "#fff9e9";
  ctx.fillRect(0, 0, pattern.width, height);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.font = '64px "Songti SC", serif';
  for (let panel = 0; panel < 4; panel++) {
    const left = panel * panelWidth;
    ctx.fillRect(left, 18, panelWidth, 12);
    ctx.fillRect(left, height - 30, panelWidth, 12);
    ctx.drawImage(stamp, left + 60, 94);
    ctx.fillText(greeting.value, left + panelWidth / 2, 786, 540);
  }

  const tab = panelWidth * 4;
  ctx.fillStyle = "#f2eee4";
  ctx.fillRect(tab, 0, pattern.width - tab, height);
  ctx.fillStyle = "#575247";
  ctx.font = "44px sans-serif";
  Array.from("粘贴边").forEach((letter, i) => ctx.fillText(letter, tab + 60, 420 + i * 60));
  ctx.strokeStyle = "#575247";
  ctx.lineWidth = 2;
  ctx.setLineDash([]);
  ctx.strokeRect(1, 1, pattern.width - 2, height - 2);
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  for (let x = panelWidth; x <= tab; x += panelWidth) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  ctx.stroke();
}

make.onclick = () => {
  drawPattern();
  desk.hidden = true;
  lamp.hidden = false;
  colors[0].focus();
  window.scrollTo(0, 0);
};
document.querySelector("#back").onclick = () => {
  lamp.hidden = true;
  desk.hidden = false;
  make.focus();
};
for (const button of colors) {
  button.onclick = () => {
    color = button.dataset.ink;
    for (const choice of colors) choice.setAttribute("aria-pressed", String(choice === button));
    drawPattern();
  };
}
greeting.oninput = drawPattern;
document.querySelector("#print-lamp").onclick = () => window.print();
