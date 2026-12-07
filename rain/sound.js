export const sampleRate = 24000;
export const seconds = 8;
const length = seconds * sampleRate;

function noiseGenerator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
}

function continuousNoise(seed, makeSample) {
  const noise = noiseGenerator(seed);
  const overlap = 1024;
  const raw = new Float32Array(length + overlap);
  for (let i = 0; i < raw.length; i++) raw[i] = makeSample(noise(), i);
  for (let i = 0; i < overlap; i++) {
    const blend = i / overlap;
    raw[i] = raw[i] * blend + raw[length + i] * (1 - blend);
  }
  return raw.subarray(0, length);
}

export function buildTracks() {
  let wash = 0;
  const rain = continuousNoise(23932, (noise, i) => {
    wash += .18 * (noise - wash);
    const swell = .81 + .19 * Math.cos(2 * Math.PI * i / length);
    return (.18 * noise + .50 * wash) * swell;
  });

  const drops = new Float32Array(length);
  const random = noiseGenerator(19417);
  for (let t = .09; t < seconds; t += .18 + .15 * (random() + 1)) {
    const onset = Math.round(t * sampleRate);
    const pitch = 910 + 300 * random();
    const volume = .20 + .065 * random();
    for (let i = 0; i < .27 * sampleRate; i++) {
      const age = i / sampleRate;
      const envelope = (1 - Math.exp(-650 * age)) * Math.exp(-27 * age);
      const phase = 2 * Math.PI * pitch * (age + .013 * (1 - Math.exp(-40 * age)));
      drops[(onset + i) % length] += volume * envelope * (Math.sin(phase) + .22 * Math.sin(phase * 1.7));
    }
  }

  let low = 0, roll = 0;
  const thunder = continuousNoise(77213, (noise, i) => {
    low += .032 * (noise - low);
    roll += .029 * (low - roll);
    const phase = 2 * Math.PI * i / length;
    const envelope = (.5 - .5 * Math.cos(phase)) ** 3;
    return (.11 * Math.sin(phase * 374) + 1.9 * roll) * envelope;
  });
  return [rain, drops, thunder];
}

export function wavBlob(tracks, levels) {
  return encodeWav(length, i => {
    let mixed = 0;
    for (let channel = 0; channel < tracks.length; channel++) mixed += tracks[channel][i] * levels[channel];
    return mixed;
  });
}

export function encodeWav(sampleCount, sampleAt) {
  const bytes = new ArrayBuffer(44 + sampleCount * 2);
  const view = new DataView(bytes);
  function text(at, value) {
    for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i));
  }
  text(0, "RIFF"); view.setUint32(4, bytes.byteLength - 8, true);
  text(8, "WAVE"); text(12, "fmt "); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, sampleCount * 2, true);
  for (let i = 0; i < sampleCount; i++) {
    const mixed = sampleAt(i);
    view.setInt16(44 + 2 * i, Math.round(Math.max(-1, Math.min(1, mixed)) * 32767), true);
  }
  return new Blob([bytes], {type:"audio/wav"});
}
