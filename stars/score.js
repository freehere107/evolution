// Position selects a note of the C major pentatonic scale across two octaves.
const notes = ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5", "G5", "A5", "C6"];
const semitones = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const pitch = star => Math.round((1090 - star.y) * 10 / (1090 - 32));
export const noteName = star => notes[pitch(star)];

export const whale = [
  [[195, 623], [330, 453], [544, 390], [766, 465], [940, 617], [1050, 525],
    [1040, 370], [1145, 460], [1280, 425], [1210, 562], [1080, 602],
    [926, 764], [633, 824], [356, 763], [195, 623]],
  [[473, 617], [633, 824], [753, 915], [720, 650]],
  [[357, 565]],
  [[365, 352], [302, 220], [192, 248]],
  [[365, 352], [412, 184], [533, 140]]
].flatMap(line => line.map(([x, y], i) => ({ x, y, start: i === 0 })));

// Each coordinate needs 11 bits. Pack both and a pen-lift flag into five base-36 digits.
const liftBit = 1 << 22;
const maxSharedStars = 512;
export function scoreLink(stars, name, tempo) {
  if (stars.length > maxSharedStars) throw new Error("链接最多容纳 512 颗星。仍可收藏完整星图。");
  const points = stars.map(({ x, y, start }) =>
    ((start ? liftBit : 0) | (x << 11) | y).toString(36).padStart(5, "0")
  ).join("");
  return new URL("./", location.href).href + "#song1/" + tempo + "/" + encodeURIComponent(name) + "/" + points;
}

export function readScore(hash) {
  const match = hash.length <= 3000 && /^#song1\/(80|120|168)\/([^/]*)\/([0-9a-z]+)$/.exec(hash);
  if (!match) return null;
  const [, tempo, title, points] = match;
  let name;
  try { name = decodeURIComponent(title); } catch { return null; }
  if (name.length > 24 || /[\u0000-\u001f]/.test(name) || points.length % 5 || points.length > maxSharedStars * 5) return null;
  const stars = [];
  for (let i = 0; i < points.length; i += 5) {
    const value = parseInt(points.slice(i, i + 5), 36);
    const start = Boolean(value & liftBit);
    const x = (value >> 11) & 2047;
    const y = value & 2047;
    if (value >= 2 * liftBit || (!i && !start) || x < 32 || x > 1408 || y < 32 || y > 1090) return null;
    stars.push({ x, y, start });
  }
  return { tempo, name, stars };
}

let audio;
let bell;
function makeBell() {
  // A soft attack and separately decaying partials give a plucked metal tine.
  const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 1.8), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / audio.sampleRate;
    const phase = 2 * Math.PI * 523.251 * t;
    samples[i] = .31 * (1 - Math.exp(-300 * t)) * (
      Math.sin(phase) * Math.exp(-3.5 * t) +
      .36 * Math.sin(2.002 * phase) * Math.exp(-5 * t) +
      .18 * Math.sin(3.99 * phase) * Math.exp(-10 * t) +
      .10 * Math.sin(5.41 * phase) * Math.exp(-22 * t)
    );
  }
  return buffer;
}

export function playScore(stars, tempo, onBeat, onEnd, onError) {
  audio ??= new AudioContext();
  bell ??= makeBell();
  const output = audio.createGain();
  output.connect(audio.destination);
  const beat = 60 / tempo;
  const timeline = [];
  stars.forEach((star, index) => {
    if (index && star.start) timeline.push(null);
    timeline.push(index);
  });

  let frame, stopped = false;
  const voices = new Set();
  function stop() {
    stopped = true;
    cancelAnimationFrame(frame);
    output.gain.setTargetAtTime(0, audio.currentTime, .008);
    for (const voice of voices) voice.stop(audio.currentTime + .05);
    setTimeout(() => output.disconnect(), 80);
  }
  audio.resume().then(() => {
    if (stopped) return;
    const start = audio.currentTime + .06;
    let next = 0, current = -1;
    function update() {
      const elapsed = (audio.currentTime - start) / beat;
      const index = Math.floor(elapsed);
      if (index >= timeline.length) {
        // Let the last note ring out naturally.
        setTimeout(() => output.disconnect(), 3700);
        onEnd();
        return;
      }
      // Schedule by the audio clock. Never replay missed notes when returning to a tab.
      next = Math.max(next, index);
      while (next < timeline.length && next <= elapsed + 1) {
        const when = start + next * beat;
        const id = timeline[next++];
        if (id === null) continue;
        const star = stars[id];
        const source = audio.createBufferSource();
        source.buffer = bell;
        source.playbackRate.value = 2 ** ((semitones[pitch(star)] - 12) / 12);
        const pan = audio.createStereoPanner();
        pan.pan.value = (star.x - 720) / 860;
        source.connect(pan).connect(output);
        voices.add(source);
        source.onended = event => voices.delete(event.target);
        source.start(when);
      }
      if (index !== current && index >= 0) {
        current = index;
        onBeat(timeline[index], index, timeline.length);
      }
      frame = requestAnimationFrame(update);
    }
    update();
  }).catch(() => {
    if (stopped) return;
    stop();
    onError();
  });
  return stop;
}
