const canvas = document.querySelector("canvas");
const print = canvas.getContext("2d");
const photo = document.querySelector("#photo");
const exposure = document.querySelector("#exposure");
const controls = document.querySelector("#controls");
const positive = document.querySelector("#positive");
const negative = document.querySelector("#negative");
const status = document.querySelector("#status");
const paper = [245, 240, 217];
const ink = [18, 47, 84];
let plate;
let inverted = false;
let loadId = 0;

// Fit the full photograph onto a bordered sheet, flattening transparent pixels onto white.
function makePlate(image) {
  const scale = Math.min(744 / image.naturalWidth, 944 / image.naturalHeight);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const luminance = new Uint8Array(width * height);
  for (let i = 0; i < luminance.length; i++) {
    const j = i * 4;
    luminance[i] = Math.round(.2126 * pixels.data[j] + .7152 * pixels.data[j+1] + .0722 * pixels.data[j+2]);
  }
  return {pixels, luminance};
}

function develop() {
  if (!plate) return;
  const ev = Number(exposure.value);
  document.querySelector("output").value = (ev > 0 ? "+" : "") + ev + " EV";
  positive.setAttribute("aria-pressed", String(!inverted));
  negative.setAttribute("aria-pressed", String(inverted));
  const {pixels, luminance} = plate;
  const tones = new Uint8ClampedArray(256 * 3);
  for (let v = 0; v < 256; v++) {
    const light = Math.min(1, ((inverted ? 255-v : v) / 255) * 2 ** ev);
    for (let c = 0; c < 3; c++) tones[v*3+c] = ink[c] + (paper[c]-ink[c]) * light;
  }
  for (let i = 0; i < luminance.length; i++) {
    const tone = luminance[i] * 3;
    pixels.data[i*4] = tones[tone];
    pixels.data[i*4+1] = tones[tone+1];
    pixels.data[i*4+2] = tones[tone+2];
  }
  print.fillStyle = "#f5f0d9";
  print.fillRect(0, 0, canvas.width, canvas.height);
  print.putImageData(pixels, Math.floor((canvas.width-pixels.width)/2), Math.floor((canvas.height-pixels.height)/2));
}

photo.onchange = async () => {
  const file = photo.files[0];
  if (!file) return;
  const request = ++loadId;
  const url = URL.createObjectURL(file);
  const image = new Image();
  status.textContent = "正在读入照片…";
  try {
    image.src = url;
    await image.decode();
    if (request !== loadId) return;
    plate = makePlate(image);
    controls.disabled = false;
    canvas.hidden = false;
    document.querySelector(".empty").hidden = true;
    develop();
    status.textContent = "已装入「" + file.name + "」。";
  } catch {
    if (request === loadId) status.textContent = "无法读取这张照片。请试试 JPG、PNG 或 WebP 图片。";
  } finally {
    URL.revokeObjectURL(url);
  }
};
positive.onclick = () => { inverted = false; develop(); };
negative.onclick = () => { inverted = true; develop(); };
exposure.oninput = develop;
document.querySelector("#save-photo").onclick = () => {
  const link = document.createElement("a");
  link.download = inverted ? "日影-负片.png" : "日影-正片.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
};
