import {buildTracks, sampleRate, wavBlob} from "./sound.js";
import {paintScene} from "./scene.js";

const sliders = [...document.querySelectorAll("input[type=range]")];
const presets = [[65,75,15],[34,19,0],[80,28,100]];
const choices = [...document.querySelectorAll("[data-preset]")];
const play = document.querySelector("#play");
const status = document.querySelector("#status");
const canvas = document.querySelector("#scene").getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let tracks, audio, buffers, startTime, animation;
let sources = [], gains = [];

function levels() {
  return sliders.map(slider => Number(slider.value) / 100);
}

function displayScene() {
  const time = sources.length && !reducedMotion.matches ? (audio.currentTime - startTime) : 0;
  paintScene(canvas, Math.max(0,time), levels());
}
function animate() {
  displayScene();
  if (sources.length && !reducedMotion.matches) animation = requestAnimationFrame(animate);
}

function updateMix() {
  const mix = levels();
  sliders.forEach((slider, i) => {
    slider.previousElementSibling.textContent = slider.value + "%";
    slider.setAttribute("aria-valuetext", slider.value + "%");
    if (gains[i]) gains[i].gain.setTargetAtTime(mix[i],audio.currentTime,.025);
  });
  choices.forEach((button,i) => button.setAttribute("aria-pressed",
    String(presets[i].every((v,j) => v === Number(sliders[j].value)))));
  displayScene();
}

function stop() {
  cancelAnimationFrame(animation);
  for (const source of sources) { source.stop(); source.disconnect(); }
  for (const gain of gains) gain.disconnect();
  sources = []; gains = [];
  play.setAttribute("aria-pressed","false");
  play.textContent = "试听循环";
  displayScene();
}

play.addEventListener("click", async () => {
  if (sources.length) { stop(); status.textContent = "试听已停止"; return; }
  play.disabled = true;
  try {
    audio ??= new AudioContext();
    await audio.resume();
    tracks ??= buildTracks();
    buffers ??= tracks.map(track => {
      const buffer = audio.createBuffer(1,track.length,sampleRate);
      buffer.copyToChannel(track,0);
      return buffer;
    });
    const mix = levels();
    startTime = audio.currentTime + .025;
    buffers.forEach((buffer,i) => {
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer; source.loop = true; gain.gain.value = mix[i];
      source.connect(gain); gain.connect(audio.destination);
      source.start(startTime);
      sources.push(source); gains.push(gain);
    });
    play.setAttribute("aria-pressed","true"); play.textContent = "停止试听";
    status.textContent = "循环播放中，可继续调音";
    animate();
  } catch {
    stop();
    status.textContent = "浏览器暂时无法试听，仍可下载 WAV。";
  } finally {
    play.disabled = false;
  }
});

sliders.forEach(slider => slider.addEventListener("input",updateMix));
choices.forEach((button,i) => button.addEventListener("click",() => {
  sliders.forEach((slider,j) => { slider.value = presets[i][j]; });
  updateMix();
}));

document.querySelector("#export").addEventListener("click", () => {
  tracks ??= buildTracks();
  const link = document.createElement("a");
  const url = URL.createObjectURL(wavBlob(tracks,levels()));
  link.href = url; link.download = "听雨-" + sliders.map(s=>s.value).join("-") + ".wav";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),30000);
  status.textContent = "已生成八秒 WAV，可在播放器中循环收听。";
});

reducedMotion.addEventListener("change", () => { cancelAnimationFrame(animation); animate(); });
window.addEventListener("pagehide", stop);
updateMix();
