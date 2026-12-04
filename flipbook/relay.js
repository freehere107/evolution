// One bit per cell, in reading order. A 12 × 12 frame occupies 18 bytes.
export function shareHash(frames, delay) {
  let bytes = "";
  for (const frame of frames) {
    for (let i = 0; i < frame.length; i += 8) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit++) {
        byte |= frame[i + bit] << bit;
      }
      bytes += String.fromCharCode(byte);
    }
  }
  const data = btoa(bytes).replaceAll("+", "-").replaceAll("/", "_");
  return "#flip1-" + delay + "-" + data;
}

export function readShare(hash) {
  const match = /^#flip1-(10|25|50)-([A-Za-z0-9_-]{24,288})$/.exec(hash);
  if (!match || match[2].length % 24 !== 0) return null;
  const bytes = atob(match[2].replaceAll("-", "+").replaceAll("_", "/"));
  const frames = [];
  for (let start = 0; start < bytes.length; start += 18) {
    const frame = new Uint8Array(144);
    for (let i = 0; i < frame.length; i++) {
      frame[i] = (bytes.charCodeAt(start + Math.floor(i / 8)) >> (i % 8)) & 1;
    }
    frames.push(frame);
  }
  return {delay: match[1], frames};
}
