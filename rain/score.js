import {buildTracks} from "./sound.js";
import {scoreBlob, transitionSeconds} from "./sequence.js";

const cues = [
  {name:"初至", seconds:4, levels:[20,12,0]},
  {name:"连绵", seconds:8, levels:[65,75,10]},
  {name:"急雨", seconds:8, levels:[88,40,85]},
  {name:"渐歇", seconds:4, levels:[13,28,0]}
];
const sliders = [...document.querySelectorAll("input[type=range]")];
const duration = document.querySelector("#duration");
const player = document.querySelector("#player");
const cursor = document.querySelector("#cursor");
const status = document.querySelector("#status");
const graph = document.querySelector("#curves");
const ctx = graph.getContext("2d");
const colors = ["#82d0d8","#edc876","#c6a2e8"];
let selected = 0;
let tracks;
let url;
let revision = 0;

const buttons = cues.map((cue,i) => {
  const button = document.createElement("button");
  button.textContent = cue.name;
  button.addEventListener("click", () => {
    selected = i;
    refresh();
  });
  document.querySelector("#cues").append(button);
  return button;
});

function totalSeconds() {
  return cues.reduce((sum,cue) => sum + cue.seconds, 0);
}

function refresh() {
  const cue = cues[selected];
  buttons.forEach((button,i) => button.setAttribute("aria-pressed", String(i === selected)));
  duration.value = cue.seconds;
  sliders.forEach((slider,i) => {
    slider.value = cue.levels[i];
    slider.previousElementSibling.textContent = slider.value + "%";
    slider.setAttribute("aria-valuetext", slider.value + "%");
  });
  const {width,height} = graph;
  const total = totalSeconds();
  document.querySelector("#total").textContent = "共 " + total + " 秒";
  ctx.clearRect(0,0,width,height);
  let pos = 0;
  for (const [i, part] of cues.entries()) {
    const x = width * pos / total;
    const w = width * part.seconds / total;
    if (i === selected) {
      ctx.fillStyle = "#243e44";
      ctx.fillRect(x,0,w,height);
    }
    ctx.fillStyle = "#48616a";
    ctx.fillRect(x,0,1,height);
    ctx.fillStyle = "#d2e2dc";
    ctx.font = "24px sans-serif";
    ctx.fillText(part.name,x+10,34);
    pos += part.seconds;
  }
  const y = value => height - 15 - value * (height - 75) / 100;
  colors.forEach((color,channel) => {
    let time = 0;
    ctx.beginPath();
    ctx.moveTo(0,y(cues[0].levels[channel]));
    cues.forEach((part,i) => {
      time += part.seconds;
      ctx.lineTo(width * (time-transitionSeconds)/total,y(part.levels[channel]));
      ctx.lineTo(width * time/total,y((cues[i+1] ?? part).levels[channel]));
    });
    ctx.lineWidth = 4;
    ctx.strokeStyle = color;
    ctx.stroke();
  });
}

function mixChanged() {
  revision++;
  if (url) {
    player.pause();
    player.removeAttribute("src");
    player.load();
    player.hidden = cursor.hidden = true;
    URL.revokeObjectURL(url);
    url = null;
  }
  status.textContent = "";
  refresh();
}

sliders.forEach((slider,i) => slider.addEventListener("input", () => {
  cues[selected].levels[i] = Number(slider.value);
  mixChanged();
}));
duration.addEventListener("change", () => {
  cues[selected].seconds = Number(duration.value);
  mixChanged();
});

function renderAudio() {
  if (!url) {
    tracks ??= buildTracks();
    url = URL.createObjectURL(scoreBlob(tracks,cues));
  }
  return url;
}

document.querySelector("#listen").addEventListener("click", async () => {
  const current = revision;
  if (!player.hasAttribute("src")) player.src = renderAudio();
  player.hidden = false;
  player.currentTime = 0;
  try {
    await player.play();
    if (current === revision) status.textContent = "正在试听整段雨谱";
  } catch {
    if (current === revision) status.textContent = "请使用播放器试听。";
  }
});
player.addEventListener("timeupdate", () => {
  cursor.hidden = player.hidden;
  cursor.style.left = (100 * player.currentTime / totalSeconds()) + "%";
});
player.addEventListener("pause", () => {
  if (!player.hidden) status.textContent = "试听已暂停";
});
player.addEventListener("ended", () => { status.textContent = "整段雨谱已播放完毕"; });
document.querySelector("#save").addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = renderAudio();
  link.download = "听雨-四幕雨谱-" + totalSeconds() + "秒.wav";
  link.click();
  status.textContent = "已生成整段雨谱 WAV";
});
refresh();
