import {sampleRate, encodeWav} from "./sound.js";

export const transitionSeconds = 2;

export function scoreBlob(tracks, cues) {
  const duration = cues.reduce((sum, cue) => sum + cue.seconds, 0);
  const end = duration * sampleRate;
  const fadeSamples = Math.round(.03 * sampleRate);
  const transition = transitionSeconds * sampleRate;
  const samples = new Float32Array(end);
  let start = 0;
  for (const [index, cue] of cues.entries()) {
    const length = cue.seconds * sampleRate;
    const nextLevels = cues[index + 1]?.levels ?? cue.levels;
    for (let offset = 0; offset < length; offset++) {
      const i = start + offset;
      const blend = Math.max(0, (offset - length + transition) / transition);
      const trackIndex = i % tracks[0].length;
      let mixed = 0;
      for (let channel = 0; channel < tracks.length; channel++) {
        const from = cue.levels[channel];
        const percent = from + blend * (nextLevels[channel] - from);
        mixed += tracks[channel][trackIndex] * percent / 100;
      }
      samples[i] = mixed * Math.min(1, i / fadeSamples, (end - 1 - i) / fadeSamples);
    }
    start += length;
  }
  return encodeWav(samples.length, i => samples[i]);
}
